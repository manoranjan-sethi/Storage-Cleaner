import { create } from 'zustand';

export type StorageCategory = 
  | 'apps' 
  | 'photos' 
  | 'videos' 
  | 'audio' 
  | 'documents' 
  | 'downloads' 
  | 'cache' 
  | 'system' 
  | 'other';

export interface CategoryBreakdown {
  category: StorageCategory;
  size: number;
  label: string;
}

export interface ScannedFile {
  uri: string;
  name: string;
  size: number;
  category: StorageCategory;
  lastModified?: number;
  isDirectory: boolean;
  /** Junk type if applicable */
  junkType?: 'cache' | 'log' | 'temp' | 'thumbnail' | 'residual' | 'apk' | 'old_download' | 'empty_folder';
  /** For duplicates: group id */
  duplicateGroupId?: string;
}

export interface DuplicateGroup {
  id: string;
  size: number;
  files: ScannedFile[];
  wastedSize: number; // (count - 1) * size
}

export interface JunkSummary {
  totalBytes: number;
  cache: number;
  logs: number;
  temp: number;
  thumbnails: number;
  residuals: number;
  apks: number;
  oldDownloads: number;
  emptyFolders: number;
  items: ScannedFile[];
}

export interface StorageSnapshot {
  totalBytes: number;
  freeBytes: number;
  usedBytes: number;
  categories: CategoryBreakdown[];
  timestamp: number;
}

export interface AppStorageInfo {
  name: string;
  packageName: string;
  icon?: string;
  appSize: number;
  cacheSize: number;
  dataSize: number;
  totalSize: number;
}

interface StorageState {
  // Overview
  totalBytes: number;
  freeBytes: number;
  usedBytes: number;
  categories: CategoryBreakdown[];
  overviewLoaded: boolean;

  // Scan
  isScanning: boolean;
  scanProgress: number;
  scanFileCount: number;
  scanError: string | null;

  // Results
  junkSummary: JunkSummary | null;
  largeFiles: ScannedFile[];
  duplicateGroups: DuplicateGroup[];
  appStorageList: AppStorageInfo[];

  // History
  snapshots: StorageSnapshot[];

  // Actions
  setOverview: (total: number, free: number, categories?: CategoryBreakdown[]) => void;
  setScanning: (scanning: boolean, progress?: number, fileCount?: number, error?: string | null) => void;
  setScanResults: (opts: {
    junk?: JunkSummary | null;
    largeFiles?: ScannedFile[];
    duplicates?: DuplicateGroup[];
    apps?: AppStorageInfo[];
  }) => void;
  addSnapshot: (snapshot: StorageSnapshot) => void;
  clearResults: () => void;
  removeJunkItems: (uris: string[]) => void;
  removeLargeFile: (uri: string) => void;
  removeDuplicateGroup: (groupId: string) => void;
}

export const useStorageStore = create<StorageState>((set) => ({
  totalBytes: 0,
  freeBytes: 0,
  usedBytes: 0,
  categories: [],
  overviewLoaded: false,

  isScanning: false,
  scanProgress: 0,
  scanFileCount: 0,
  scanError: null,

  junkSummary: null,
  largeFiles: [],
  duplicateGroups: [],
  appStorageList: [],

  snapshots: [],

  setOverview: (total, free, categories) =>
    set({
      totalBytes: total,
      freeBytes: free,
      usedBytes: total - free,
      categories: categories ?? [],
      overviewLoaded: true,
    }),

  setScanning: (scanning, progress = 0, fileCount = 0, error = null) =>
    set({
      isScanning: scanning,
      scanProgress: progress,
      scanFileCount: fileCount,
      scanError: error,
    }),

  setScanResults: ({ junk, largeFiles, duplicates, apps }) =>
    set((s) => ({
      ...(junk !== undefined && { junkSummary: junk }),
      ...(largeFiles !== undefined && { largeFiles }),
      ...(duplicates !== undefined && { duplicateGroups: duplicates }),
      ...(apps !== undefined && { appStorageList: apps }),
    })),

  addSnapshot: (snapshot) =>
    set((s) => ({
      snapshots: [snapshot, ...s.snapshots].slice(0, 30),
    })),

  clearResults: () =>
    set({
      junkSummary: null,
      largeFiles: [],
      duplicateGroups: [],
      appStorageList: [],
    }),

  removeJunkItems: (uris) =>
    set((s) => {
      if (!s.junkSummary) return s;
      const set = new Set(uris);
      const items = s.junkSummary.items.filter((i) => !set.has(i.uri));
      const totalBytes = items.reduce((a, i) => a + i.size, 0);
      const sum = (junkType: ScannedFile['junkType']) =>
        items.filter((i) => i.junkType === junkType).reduce((a, i) => a + i.size, 0);
      return {
        junkSummary: {
          ...s.junkSummary,
          items,
          totalBytes,
          cache: sum('cache'),
          logs: sum('log'),
          temp: sum('temp'),
          thumbnails: sum('thumbnail'),
          residuals: sum('residual'),
          apks: sum('apk'),
          oldDownloads: sum('old_download'),
          emptyFolders: 0,
        },
      };
    }),

  removeLargeFile: (uri) =>
    set((s) => ({ largeFiles: s.largeFiles.filter((f) => f.uri !== uri) })),

  removeDuplicateGroup: (groupId) =>
    set((s) => ({
      duplicateGroups: s.duplicateGroups.filter((g) => g.id !== groupId),
    })),
}));
