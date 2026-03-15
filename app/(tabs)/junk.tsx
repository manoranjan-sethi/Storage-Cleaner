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

export default function JunkScreen() {
  const junkSummary = useStorageStore((s) => s.junkSummary);
  const setOverview = useStorageStore((s) => s.setOverview);
  const removeJunkItems = useStorageStore((s) => s.removeJunkItems);
  const { deleteFiles } = useFileSystem();
  const [cleaning, setCleaning] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggleSelect = (uri: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(uri)) next.delete(uri);
      else next.add(uri);
      return next;
    });
  };

  const selectAll = () => {
    if (!junkSummary) return;
    if (selected.size === junkSummary.items.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(junkSummary.items.map((i) => i.uri)));
    }
  };

  const handleCleanSelected = () => {
    const toDelete = selected.size > 0 ? Array.from(selected) : junkSummary?.items.map((i) => i.uri) ?? [];
    if (toDelete.length === 0) return;
    Alert.alert(
      'Delete files?',
      `This will permanently delete ${toDelete.length} item(s) (${formatSize(toDelete.reduce((a, uri) => {
        const item = junkSummary?.items.find((i) => i.uri === uri);
        return a + (item?.size ?? 0);
      }, 0))}). This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setCleaning(true);
            const { deleted, failed } = await deleteFiles(toDelete);
            removeJunkItems(toDelete.filter((u) => !failed.includes(u)));
            setSelected(new Set());
            setCleaning(false);
            if (failed.length > 0) {
              Alert.alert('Done', `Deleted ${deleted} item(s). ${failed.length} could not be deleted (permissions).`);
            }
          },
        },
      ]
    );
  };

  if (!junkSummary) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No junk data yet</Text>
        <Text style={styles.emptySubtitle}>
          Run a scan from the Scan tab to find cache, logs, and temp files.
        </Text>
      </View>
    );
  }

  const total = junkSummary.totalBytes;
  const items = junkSummary.items;
  const hasSelection = selected.size > 0;
  const selectedSize = items.filter((i) => selected.has(i.uri)).reduce((a, i) => a + i.size, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.totalLabel}>Total junk</Text>
        <Text style={styles.totalValue}>{formatSize(total)}</Text>
      </View>
      <View style={styles.breakdown}>
        {junkSummary.cache > 0 && (
          <Text style={styles.breakdownRow}>Cache: {formatSize(junkSummary.cache)}</Text>
        )}
        {junkSummary.logs > 0 && (
          <Text style={styles.breakdownRow}>Logs: {formatSize(junkSummary.logs)}</Text>
        )}
        {junkSummary.temp > 0 && (
          <Text style={styles.breakdownRow}>Temp: {formatSize(junkSummary.temp)}</Text>
        )}
        {junkSummary.thumbnails > 0 && (
          <Text style={styles.breakdownRow}>Thumbnails: {formatSize(junkSummary.thumbnails)}</Text>
        )}
        {junkSummary.oldDownloads > 0 && (
          <Text style={styles.breakdownRow}>Old downloads: {formatSize(junkSummary.oldDownloads)}</Text>
        )}
      </View>
      <Pressable style={styles.selectAll} onPress={selectAll}>
        <Text style={styles.selectAllText}>
          {selected.size === items.length ? 'Deselect all' : 'Select all'}
        </Text>
      </Pressable>
      <View style={styles.list}>
        {items.slice(0, 100).map((item) => (
          <FileListItem
            key={item.uri}
            file={item}
            selected={selected.has(item.uri)}
            onPress={() => toggleSelect(item.uri)}
          />
        ))}
        {items.length > 100 && (
          <Text style={styles.more}>+ {items.length - 100} more items</Text>
        )}
      </View>
      <Pressable
        onPress={handleCleanSelected}
        disabled={cleaning || items.length === 0}
        style={[
          styles.cleanButton,
          (cleaning || items.length === 0) && styles.cleanButtonDisabled,
        ]}
      >
        {cleaning ? (
          <ActivityIndicator color={COLORS.background} />
        ) : (
          <Text style={styles.cleanButtonText}>
            {hasSelection
              ? `Clean selected (${formatSize(selectedSize)})`
              : 'Clean all junk'}
          </Text>
        )}
      </Pressable>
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
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  totalValue: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  breakdown: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  breakdownRow: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  selectAll: {
    alignSelf: 'flex-end',
    marginBottom: 8,
  },
  selectAllText: {
    fontSize: 14,
    color: COLORS.tint,
    fontWeight: '500',
  },
  list: {
    marginBottom: 24,
  },
  more: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  cleanButton: {
    backgroundColor: COLORS.cache,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cleanButtonDisabled: {
    opacity: 0.5,
  },
  cleanButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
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
