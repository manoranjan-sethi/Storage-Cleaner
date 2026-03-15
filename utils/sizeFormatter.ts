/**
 * Format bytes to human-readable string (e.g. 1.2 GB, 340 MB)
 */
export function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value % 1 === 0 ? value : value.toFixed(1)} ${sizes[i]}`;
}

/**
 * Format bytes to short form for charts (e.g. 1.2G, 340M)
 */
export function formatSizeShort(bytes: number): string {
  if (bytes === 0) return '0';
  const k = 1024;
  const sizes = ['B', 'K', 'M', 'G', 'T'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value % 1 === 0 ? value : value.toFixed(1)}${sizes[i]}`;
}

export const LARGE_FILE_THRESHOLD_BYTES = 50 * 1024 * 1024; // 50 MB
export const LARGE_FILE_LIST_THRESHOLD_BYTES = 10 * 1024 * 1024; // 10 MB for list
export const OLD_FILE_DAYS = 30;
