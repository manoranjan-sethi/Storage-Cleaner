import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import type { ScannedFile } from '@/store/storageStore';
import { formatSize } from '@/utils/sizeFormatter';
import { COLORS } from '@/constants/Colors';

const EXT_ICONS: Record<string, string> = {
  image: '🖼',
  video: '🎬',
  audio: '🎵',
  doc: '📄',
  apk: '📦',
};

function getIcon(file: ScannedFile): string {
  const n = file.name.toLowerCase();
  if (n.endsWith('.apk')) return EXT_ICONS.apk;
  if (/\.(jpg|jpeg|png|gif|webp|heic)$/.test(n)) return EXT_ICONS.image;
  if (/\.(mp4|mkv|avi|mov|webm|3gp|m4v)$/.test(n)) return EXT_ICONS.video;
  if (/\.(mp3|m4a|wav|ogg|flac|aac|opus)$/.test(n)) return EXT_ICONS.audio;
  return EXT_ICONS.doc;
}

export function FileListItem({
  file,
  onPress,
  onLongPress,
  selected,
  showDate,
}: {
  file: ScannedFile;
  onPress?: () => void;
  onLongPress?: () => void;
  selected?: boolean;
  showDate?: boolean;
}) {
  const dateStr =
    showDate && file.lastModified
      ? new Date(file.lastModified).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : null;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.row,
        selected && styles.rowSelected,
        pressed && styles.rowPressed,
      ]}
    >
      <Text style={styles.icon}>{getIcon(file)}</Text>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {file.name}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.size}>{formatSize(file.size)}</Text>
          {dateStr && (
            <Text style={styles.date}>{dateStr}</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginBottom: 8,
  },
  rowSelected: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.tint,
  },
  rowPressed: {
    opacity: 0.85,
  },
  icon: {
    fontSize: 28,
    marginRight: 14,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 12,
  },
  size: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  date: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});
