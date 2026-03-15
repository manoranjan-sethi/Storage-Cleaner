import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import type { ScannedFile, StorageCategory, JunkSummary } from '@/store/storageStore';
import {
  LARGE_FILE_THRESHOLD_BYTES,
  LARGE_FILE_LIST_THRESHOLD_BYTES,
  OLD_FILE_DAYS,
} from './sizeFormatter';

/** Android paths to scan when we have storage permission (check existence before use) */
export const SCAN_ROOTS_ANDROID = [
  '/storage/emulated/0/',
  '/storage/emulated/0/Download/',
  '/storage/emulated/0/Downloads/',
  '/storage/emulated/0/DCIM/',
  '/storage/emulated/0/Pictures/',
  '/storage/emulated/0/Movies/',
  '/storage/emulated/0/Music/',
  '/storage/emulated/0/Documents/',
  '/storage/emulated/0/Android/data/',
  '/storage/emulated/0/WhatsApp/',
  '/storage/emulated/0/WhatsApp Media/',
  '/storage/emulated/0/Telegram/',
  '/storage/emulated/0/Android/obb/',
];

const CACHE_NAMES = ['cache', 'Cache', '.cache', 'caches'];
const SKIP_DIRS = ['proc', 'sys', 'dev', 'acct', 'config', '.', '..'];
const LOG_EXTENSIONS = ['.log', '.txt'];
const LOG_PATHS = ['log', 'logs'];
const THUMB_PATHS = ['thumbnails', 'Thumbnails', '.thumbnails', 'DCIM/.thumbnails'];
const TEMP_NAMES = ['temp', 'tmp', '.tmp', '.temp', 'tmpdir'];
const APK_EXT = '.apk';
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic', '.heif'];
const VIDEO_EXTENSIONS = ['.mp4', '.mkv', '.avi', '.mov', '.webm', '.3gp', '.m4v'];
const AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.wav', '.ogg', '.flac', '.aac', '.opus'];
const DOC_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'];

function getCategoryFromPath(uri: string, name: string): StorageCategory {
  const lower = (uri + name).toLowerCase();
  if (lower.includes('dcim') || lower.includes('picture') || lower.includes('photo') || IMAGE_EXTENSIONS.some((e) => name.toLowerCase().endsWith(e))) return 'photos';
  if (lower.includes('movie') || lower.includes('video') || VIDEO_EXTENSIONS.some((e) => name.toLowerCase().endsWith(e))) return 'videos';
  if (lower.includes('music') || lower.includes('audio') || AUDIO_EXTENSIONS.some((e) => name.toLowerCase().endsWith(e))) return 'audio';
  if (lower.includes('download') || lower.includes('downloads')) return 'downloads';
  if (DOC_EXTENSIONS.some((e) => name.toLowerCase().endsWith(e)) || lower.includes('document')) return 'documents';
  if (CACHE_NAMES.some((c) => lower.includes(c)) || lower.includes('/cache/')) return 'cache';
  if (lower.includes('android') || lower.includes('data/data') || lower.includes('system')) return 'system';
  return 'other';
}

function isJunkType(
  uri: string,
  name: string,
  size: number,
  lastModified: number,
  isDir: boolean
): ScannedFile['junkType'] | undefined {
  const lowerUri = uri.toLowerCase();
  const lowerName = name.toLowerCase();

  if (isDir) {
    if (CACHE_NAMES.some((c) => lowerName === c || lowerUri.endsWith('/' + c))) return 'cache';
    if (THUMB_PATHS.some((p) => lowerUri.includes(p))) return 'thumbnail';
    if (TEMP_NAMES.some((t) => lowerName === t || lowerName === t.slice(1))) return 'temp';
    if (LOG_PATHS.some((p) => lowerName === p)) return 'log';
    return undefined;
  }

  if (lowerName.endsWith(APK_EXT)) return 'apk';
  if (LOG_EXTENSIONS.some((e) => lowerName.endsWith(e)) && (lowerUri.includes('log') || size < 5 * 1024 * 1024)) return 'log';
  if (CACHE_NAMES.some((c) => lowerUri.includes('/' + c + '/'))) return 'cache';
  if (THUMB_PATHS.some((p) => lowerUri.includes(p))) return 'thumbnail';
  if (TEMP_NAMES.some((t) => lowerUri.includes(t))) return 'temp';

  const daysSinceModified = (Date.now() - lastModified) / (1000 * 60 * 60 * 24);
  if (lowerUri.includes('download') && daysSinceModified >= OLD_FILE_DAYS) return 'old_download';

  return undefined;
}

export interface ScanCallbacks {
  onProgress?: (progress: number, fileCount: number) => void;
  onFile?: (file: ScannedFile) => void;
}

const YIELD_EVERY_FILES = 50;
/** Skip a dir/file if it doesn't respond within this time (avoids hang at e.g. 3184 files) */
const OPERATION_TIMEOUT_MS = 12_000;
/** Max files to collect per root directory — then stop descending to avoid one folder blocking the rest */
const MAX_FILES_PER_DIR = 15_000;

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), ms)
    ),
  ]);
}

/** Returns all roots to scan: app dirs + on Android any SCAN_ROOTS that exist */
export async function getAccessibleScanRoots(): Promise<string[]> {
  const roots: string[] = [];
  if (FileSystem.cacheDirectory) roots.push(FileSystem.cacheDirectory);
  if (FileSystem.documentDirectory) roots.push(FileSystem.documentDirectory);

  if (Platform.OS === 'android') {
    for (const path of SCAN_ROOTS_ANDROID) {
      try {
        const info = await FileSystem.getInfoAsync(path);
        if (info?.exists && info.isDirectory) roots.push(path);
      } catch {
        // Skip inaccessible path
      }
    }
  }
  return roots;
}

export async function scanDirectory(
  dirUri: string,
  callbacks: ScanCallbacks,
  options: { maxDepth?: number; currentDepth?: number; fileCap?: number } = {}
): Promise<ScannedFile[]> {
  const { maxDepth = 8, currentDepth = 0, fileCap = MAX_FILES_PER_DIR } = options;
  const results: ScannedFile[] = [];
  let filesSinceYield = 0;

  try {
    const entries = await withTimeout(
      FileSystem.readDirectoryAsync(dirUri),
      OPERATION_TIMEOUT_MS
    );
    if (!Array.isArray(entries)) return results;

    for (const name of entries) {
      if (results.length >= fileCap) break;

      if (!name) continue;
      const nameLower = name.toLowerCase();
      if (SKIP_DIRS.some((d) => nameLower === d.toLowerCase())) continue;

      const fullUri = dirUri.endsWith('/') ? dirUri + name : dirUri + '/' + name;
      try {
        const info = await withTimeout(
          FileSystem.getInfoAsync(fullUri),
          OPERATION_TIMEOUT_MS
        );
        if (!info || !info.exists) continue;

        const isDir = info.isDirectory ?? false;
        const size = (info.size ?? 0) as number;
        const lastModified = (info as { modificationTime?: number }).modificationTime ?? Date.now() / 1000;
        const modMs = typeof lastModified === 'number' && lastModified < 1e12 ? lastModified * 1000 : lastModified;

        const category = getCategoryFromPath(fullUri, name);
        const junkType = isJunkType(fullUri, name, size, modMs, isDir);

        const fileEntry: ScannedFile = {
          uri: fullUri,
          name,
          size: isDir ? 0 : size,
          category,
          lastModified: modMs,
          isDirectory: isDir,
          ...(junkType && { junkType }),
        };

        if (!isDir) {
          results.push(fileEntry);
          try {
            callbacks.onFile?.(fileEntry);
          } catch {
            // Progress callback must not break the scan
          }
          filesSinceYield++;
          if (filesSinceYield >= YIELD_EVERY_FILES) {
            filesSinceYield = 0;
            await yieldToEventLoop();
          }
        } else if (currentDepth < maxDepth) {
          try {
            const remainingCap = fileCap - results.length;
            if (remainingCap <= 0) break;
            const sub = await withTimeout(
              scanDirectory(fullUri, callbacks, {
                maxDepth,
                currentDepth: currentDepth + 1,
                fileCap: Math.min(remainingCap, MAX_FILES_PER_DIR),
              }),
              OPERATION_TIMEOUT_MS
            );
            results.push(...sub);
          } catch {
            // Skip this subdirectory (timeout, permission, etc.)
          }
        }
      } catch {
        // Skip inaccessible entry (permission, symlink, timeout)
      }
    }
  } catch (_) {
    // Directory not readable or timeout — return whatever we have
  }

  return results;
}


export function buildJunkSummary(files: ScannedFile[]): JunkSummary {
  const items = files.filter((f) => f.junkType && !f.isDirectory);
  const totalBytes = items.reduce((a, i) => a + i.size, 0);
  const byType = (t: ScannedFile['junkType']) =>
    items.filter((i) => i.junkType === t).reduce((a, i) => a + i.size, 0);
  return {
    totalBytes,
    cache: byType('cache'),
    logs: byType('log'),
    temp: byType('temp'),
    thumbnails: byType('thumbnail'),
    residuals: byType('residual'),
    apks: byType('apk'),
    oldDownloads: byType('old_download'),
    emptyFolders: 0,
    items,
  };
}

export function getLargeFiles(files: ScannedFile[], thresholdBytes = LARGE_FILE_LIST_THRESHOLD_BYTES): ScannedFile[] {
  return files
    .filter((f) => !f.isDirectory && f.size >= thresholdBytes)
    .sort((a, b) => b.size - a.size);
}

export function getFilesLargerThan50MB(files: ScannedFile[]): ScannedFile[] {
  return files.filter((f) => !f.isDirectory && f.size >= LARGE_FILE_THRESHOLD_BYTES);
}
