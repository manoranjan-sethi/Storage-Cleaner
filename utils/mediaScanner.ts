import * as MediaLibrary from 'expo-media-library';
import type { ScannedFile } from '@/store/storageStore';

const MEDIA_PAGE_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), ms)
    ),
  ]);
}

function mediaTypeToCategory(
  mediaType: string
): ScannedFile['category'] {
  switch (mediaType) {
    case 'photo':
      return 'photos';
    case 'video':
    case 'pairedVideo':
      return 'videos';
    case 'audio':
      return 'audio';
    default:
      return 'other';
  }
}

/**
 * Fetch all photos, videos, and audio from the device via expo-media-library.
 * Bypasses scoped storage for media. Returns ScannedFile[] for merging with directory scan.
 */
export async function fetchAllMedia(
  onProgress?: (count: number) => void
): Promise<ScannedFile[]> {
  const { status } = await MediaLibrary.requestPermissionsAsync(false);
  if (status !== 'granted') return [];

  const results: ScannedFile[] = [];
  let after: string | undefined;
  let hasMore = true;
  const pageSize = 500;

  while (hasMore) {
    try {
      const page = await withTimeout(
        MediaLibrary.getAssetsAsync({
          first: pageSize,
          after,
          sortBy: [[MediaLibrary.SortBy.creationTime, false]],
        }),
        MEDIA_PAGE_TIMEOUT_MS
      );

      if (!page?.assets?.length) {
        hasMore = false;
        break;
      }

      for (const asset of page.assets) {
        try {
          const category = mediaTypeToCategory(asset.mediaType);
          const name = asset.filename || asset.uri.split('/').pop() || 'unknown';
          results.push({
            uri: asset.uri,
            name,
            size: 0,
            category,
            lastModified: asset.modificationTime ? asset.modificationTime * 1000 : undefined,
            isDirectory: false,
          });
        } catch {
          // Skip malformed asset
        }
      }

      onProgress?.(results.length);
      hasMore = page.hasNextPage === true && !!page.endCursor;
      after = page.endCursor;

      if (results.length % 500 === 0 && results.length > 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch {
      // getAssetsAsync failed (e.g. permission, native error) — stop pagination, return what we have
      hasMore = false;
    }
  }

  return results;
}
