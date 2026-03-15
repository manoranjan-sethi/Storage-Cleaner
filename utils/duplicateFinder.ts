import type { ScannedFile, DuplicateGroup } from '@/store/storageStore';

/**
 * Group files by (name + size). Same name + same size = likely duplicate.
 */
export function findDuplicateGroups(files: ScannedFile[]): DuplicateGroup[] {
  const byKey = new Map<string, ScannedFile[]>();
  const fileList = files.filter((f) => !f.isDirectory && f.size > 0);

  for (const f of fileList) {
    const key = `${f.name.toLowerCase()}|${f.size}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key)!.push(f);
  }

  const groups: DuplicateGroup[] = [];
  let id = 0;
  for (const [, list] of byKey) {
    if (list.length < 2) continue;
    const size = list[0].size;
    const wastedSize = (list.length - 1) * size;
    groups.push({
      id: `dup-${++id}`,
      size,
      files: list,
      wastedSize,
    });
  }

  return groups.sort((a, b) => b.wastedSize - a.wastedSize);
}
