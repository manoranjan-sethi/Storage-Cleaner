import { useCallback } from 'react';
import * as FileSystem from 'expo-file-system/legacy';

export function useFileSystem() {
  const deleteFile = useCallback(async (uri: string): Promise<boolean> => {
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
      return true;
    } catch {
      return false;
    }
  }, []);

  const deleteFiles = useCallback(async (uris: string[]): Promise<{ deleted: number; failed: string[] }> => {
    let deleted = 0;
    const failed: string[] = [];
    for (const uri of uris) {
      const ok = await deleteFile(uri);
      if (ok) deleted++;
      else failed.push(uri);
    }
    return { deleted, failed };
  }, [deleteFile]);

  return { deleteFile, deleteFiles };
}
