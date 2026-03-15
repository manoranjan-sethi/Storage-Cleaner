import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { useStorageStore } from '@/store/storageStore';
import { useFileSystem } from '@/hooks/useFileSystem';
import { FileListItem } from '@/components/FileListItem';
import { COLORS } from '@/constants/Colors';
import { formatSize } from '@/utils/sizeFormatter';

export default function LargeFilesScreen() {
  const largeFiles = useStorageStore((s) => s.largeFiles);
  const removeLargeFile = useStorageStore((s) => s.removeLargeFile);
  const { deleteFile } = useFileSystem();
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = (uri: string, name: string) => {
    Alert.alert(
      'Delete file?',
      `Permanently delete "${name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(uri);
            const ok = await deleteFile(uri);
            setDeleting(null);
            if (ok) removeLargeFile(uri);
          },
        },
      ]
    );
  };

  const handleOpen = (uri: string) => {
    if (Platform.OS === 'web') return;
    Linking.openURL(uri).catch(() => {});
  };

  if (largeFiles.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No large files</Text>
        <Text style={styles.emptySubtitle}>
          Run a scan to find files larger than 10 MB.
        </Text>
      </View>
    );
  }

  const totalSize = largeFiles.reduce((a, f) => a + f.size, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.count}>{largeFiles.length} files</Text>
        <Text style={styles.total}>{formatSize(totalSize)} total</Text>
      </View>
      {largeFiles.map((file) => (
        <View key={file.uri} style={styles.itemRow}>
          <Pressable
            style={styles.filePress}
            onPress={() => handleOpen(file.uri)}
          >
            <FileListItem file={file} showDate />
          </Pressable>
          <Pressable
            style={styles.deleteBtn}
            onPress={() => handleDelete(file.uri, file.name)}
            disabled={deleting === file.uri}
          >
            {deleting === file.uri ? (
              <ActivityIndicator size="small" color={COLORS.cache} />
            ) : (
              <Text style={styles.deleteBtnText}>Delete</Text>
            )}
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  count: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  total: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  filePress: {
    flex: 1,
  },
  deleteBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginLeft: 8,
  },
  deleteBtnText: {
    fontSize: 14,
    color: COLORS.cache,
    fontWeight: '600',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
});
