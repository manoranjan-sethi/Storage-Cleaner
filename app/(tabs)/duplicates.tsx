import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useStorageStore } from '@/store/storageStore';
import { useFileSystem } from '@/hooks/useFileSystem';
import { FileListItem } from '@/components/FileListItem';
import { COLORS } from '@/constants/Colors';
import { formatSize } from '@/utils/sizeFormatter';

export default function DuplicatesScreen() {
  const duplicateGroups = useStorageStore((s) => s.duplicateGroups);
  const removeDuplicateGroup = useStorageStore((s) => s.removeDuplicateGroup);
  const { deleteFiles } = useFileSystem();
  const [processing, setProcessing] = useState<string | null>(null);

  const handleKeepOne = (groupId: string, keepUri: string) => {
    const group = duplicateGroups.find((g) => g.id === groupId);
    if (!group) return;
    const toDelete = group.files.filter((f) => f.uri !== keepUri).map((f) => f.uri);
    if (toDelete.length === 0) return;
    Alert.alert(
      'Delete duplicates?',
      `Keep 1 file and delete ${toDelete.length} duplicate(s) (${formatSize(group.wastedSize)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setProcessing(groupId);
            const { deleted } = await deleteFiles(toDelete);
            setProcessing(null);
            if (deleted > 0) removeDuplicateGroup(groupId);
          },
        },
      ]
    );
  };

  if (duplicateGroups.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No duplicates found</Text>
        <Text style={styles.emptySubtitle}>
          Run a scan to find files with the same name and size.
        </Text>
      </View>
    );
  }

  const totalWasted = duplicateGroups.reduce((a, g) => a + g.wastedSize, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.count}>{duplicateGroups.length} groups</Text>
        <Text style={styles.wasted}>Wasting {formatSize(totalWasted)}</Text>
      </View>
      {duplicateGroups.map((group) => (
        <View key={group.id} style={styles.group}>
          <View style={styles.groupHeader}>
            <Text style={styles.groupSize}>{formatSize(group.size)} × {group.files.length}</Text>
            <Text style={styles.groupWasted}>Waste: {formatSize(group.wastedSize)}</Text>
          </View>
          {group.files.map((file, idx) => (
            <View key={file.uri} style={styles.fileRow}>
              <FileListItem file={file} showDate />
              <Pressable
                style={[
                  styles.keepBtn,
                  processing === group.id && styles.keepBtnDisabled,
                ]}
                onPress={() => handleKeepOne(group.id, file.uri)}
                disabled={processing === group.id}
              >
                {processing === group.id ? (
                  <ActivityIndicator size="small" color={COLORS.tint} />
                ) : (
                  <Text style={styles.keepBtnText}>Keep this</Text>
                )}
              </Pressable>
            </View>
          ))}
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
    marginBottom: 20,
  },
  count: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  wasted: {
    fontSize: 14,
    color: COLORS.cache,
    fontWeight: '500',
  },
  group: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  groupSize: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  groupWasted: {
    fontSize: 13,
    color: COLORS.cache,
    fontWeight: '500',
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  keepBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginLeft: 8,
  },
  keepBtnDisabled: {
    opacity: 0.6,
  },
  keepBtnText: {
    fontSize: 13,
    color: COLORS.tint,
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
