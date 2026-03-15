import { useCallback } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { useStorageStore } from '@/store/storageStore';
import {
  scanDirectory,
  buildJunkSummary,
  getLargeFiles,
  getAccessibleScanRoots,
} from '@/utils/fileScanner';
import { fetchAllMedia } from '@/utils/mediaScanner';
import { requestStoragePermission } from '@/utils/permissions';
import { findDuplicateGroups } from '@/utils/duplicateFinder';
import { LARGE_FILE_LIST_THRESHOLD_BYTES } from '@/utils/sizeFormatter';
import type { CategoryBreakdown, StorageCategory, ScannedFile } from '@/store/storageStore';

async function getStorageOverview(): Promise<{ total: number; free: number }> {
  try {
    const [total, free] = await Promise.all([
      FileSystem.getTotalDiskCapacityAsync?.() ?? 0,
      FileSystem.getFreeDiskStorageAsync?.() ?? 0,
    ]);
    return { total: total || 0, free: free || 0 };
  } catch {
    return { total: 0, free: 0 };
  }
}

/** Build category breakdown from total/free and optional category sizes */
function buildCategories(
  total: number,
  free: number,
  categorySizes?: Partial<Record<StorageCategory, number>>
): CategoryBreakdown[] {
  const used = total - free;
  const labels: Record<StorageCategory, string> = {
    apps: 'Apps',
    photos: 'Photos',
    videos: 'Videos',
    audio: 'Audio',
    documents: 'Documents',
    downloads: 'Downloads',
    cache: 'Cache',
    system: 'System',
    other: 'Other',
  };
  const order: StorageCategory[] = [
    'cache', 'photos', 'videos', 'apps', 'audio', 'documents', 'downloads', 'system', 'other',
  ];
  const withSizes = order.map((cat) => ({
    category: cat,
    size: categorySizes?.[cat] ?? 0,
    label: labels[cat],
  }));
  const accounted = withSizes.reduce((a, c) => a + c.size, 0);
  const otherSize = Math.max(0, used - accounted);
  const result = withSizes.map((c) =>
    c.category === 'other' ? { ...c, size: c.size + otherSize } : c
  );
  return result.filter((c) => c.size > 0 || c.category === 'other');
}

function dedupeByUri(files: ScannedFile[]): ScannedFile[] {
  const seen = new Set<string>();
  return files.filter((f) => {
    const key = f.uri.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function useStorageOverview() {
  const setOverview = useStorageStore((s) => s.setOverview);

  const load = useCallback(async () => {
    const { total, free } = await getStorageOverview();
    setOverview(total, free);
  }, [setOverview]);

  return { load };
}

export function useStorageScan() {
  const setScanning = useStorageStore((s) => s.setScanning);
  const setScanResults = useStorageStore((s) => s.setScanResults);
  const setOverview = useStorageStore((s) => s.setOverview);
  const addSnapshot = useStorageStore((s) => s.addSnapshot);

  const runScan = useCallback(async () => {
    const granted = await requestStoragePermission();
    if (!granted) {
      setScanning(false, 0, 0, 'Storage permission is required to scan files.');
      return;
    }

    setScanning(true, 0, 0, null);
    const allFiles: ScannedFile[] = [];
    const dirErrors: string[] = [];
    let finalError: string | null = null;

    try {
      setScanning(true, 0.05, 0, null);

      try {
        const mediaFiles = await fetchAllMedia((count) => {
          setScanning(true, 0.1, count, null);
        });
        allFiles.push(...mediaFiles);
      } catch {
        dirErrors.push('Media library scan failed or was denied.');
      }
      setScanning(true, 0.15, allFiles.length, null);

      let roots: string[] = [];
      try {
        roots = await getAccessibleScanRoots();
      } catch {
        dirErrors.push('Could not get scan roots.');
      }

      const totalSteps = Math.max(roots.length, 1);
      if (roots.length === 0) {
        if (allFiles.length === 0) {
          finalError = 'No accessible directories to scan. Grant "All files" access in Settings.';
        }
        setScanning(true, 1, allFiles.length, finalError);
      } else {
        let runningCount = allFiles.length;
        for (let i = 0; i < roots.length; i++) {
          const root = roots[i];
          try {
            const files = await scanDirectory(root, {
              onFile: () => {
                runningCount++;
                try {
                  setScanning(
                    true,
                    0.15 + (0.85 * (i + 0.5)) / totalSteps,
                    runningCount,
                    null
                  );
                } catch {
                  // Ignore state update errors
                }
              },
            });
            allFiles.push(...files);
            runningCount = allFiles.length;
            setScanning(true, 0.15 + (0.85 * (i + 1)) / totalSteps, runningCount, null);
          } catch (err) {
            dirErrors.push(err instanceof Error ? err.message : String(err));
          }
        }

        const deduped = dedupeByUri(allFiles);
        allFiles.length = 0;
        allFiles.push(...deduped);

        finalError =
          dirErrors.length > 0
            ? `Some folders could not be read. ${allFiles.length.toLocaleString()} files scanned.`
            : null;
        setScanning(true, 1, allFiles.length, finalError);
      }

      try {
        const junkSummary = buildJunkSummary(allFiles);
        const largeFiles = getLargeFiles(allFiles, LARGE_FILE_LIST_THRESHOLD_BYTES);
        const duplicateGroups = findDuplicateGroups(allFiles);

        const categorySizes: Partial<Record<StorageCategory, number>> = {};
        for (const f of allFiles) {
          categorySizes[f.category] = (categorySizes[f.category] ?? 0) + f.size;
        }

        setScanResults({
          junk: junkSummary,
          largeFiles,
          duplicates: duplicateGroups,
          apps: [],
        });

        const { total, free } = await getStorageOverview();
        const categories = buildCategories(total, free, categorySizes);
        setOverview(total, free, categories);
        addSnapshot({
          totalBytes: total,
          freeBytes: free,
          usedBytes: total - free,
          categories,
          timestamp: Date.now(),
        });
      } catch (postError) {
        finalError = postError instanceof Error ? postError.message : 'Failed to process results';
        if (allFiles.length > 0) {
          try {
            setScanResults({
              junk: buildJunkSummary(allFiles),
              largeFiles: getLargeFiles(allFiles, LARGE_FILE_LIST_THRESHOLD_BYTES),
              duplicates: findDuplicateGroups(allFiles),
              apps: [],
            });
          } catch {
            // Keep partial file count visible even if we can't build summaries
          }
        }
      }
    } catch (e) {
      finalError = e instanceof Error ? e.message : 'Scan failed';
      setScanning(false, 0, allFiles?.length ?? 0, finalError);
    } finally {
      setScanning(false, 1, allFiles?.length ?? 0, finalError ?? null);
    }
  }, [setScanning, setScanResults, setOverview, addSnapshot]);

  return { runScan };
}
