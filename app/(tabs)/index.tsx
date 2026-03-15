import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { router } from 'expo-router';
import { StorageDonut } from '@/components/StorageDonut';
import { RecommendationCard } from '@/components/RecommendationCard';
import { useStorageStore } from '@/store/storageStore';
import { useStorageOverview } from '@/hooks/useStorageScan';
import { COLORS } from '@/constants/Colors';
import { formatSize } from '@/utils/sizeFormatter';

export default function OverviewScreen() {
  const { load } = useStorageOverview();
  const totalBytes = useStorageStore((s) => s.totalBytes);
  const freeBytes = useStorageStore((s) => s.freeBytes);
  const categories = useStorageStore((s) => s.categories);
  const overviewLoaded = useStorageStore((s) => s.overviewLoaded);
  const junkSummary = useStorageStore((s) => s.junkSummary);
  const duplicateGroups = useStorageStore((s) => s.duplicateGroups);
  const largeFiles = useStorageStore((s) => s.largeFiles);
  const [refreshing, setRefreshing] = React.useState(false);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const usedBytes = totalBytes - freeBytes;
  const hasScanData = junkSummary || duplicateGroups.length > 0 || largeFiles.length > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.tint}
        />
      }
    >
      {overviewLoaded ? (
        <>
          <StorageDonut
            totalBytes={totalBytes}
            freeBytes={freeBytes}
            categories={categories}
            animated
          />
          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>Total storage</Text>
            <Text style={styles.summaryValue}>{formatSize(totalBytes)}</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.scanCta, pressed && styles.scanCtaPressed]}
            onPress={() => router.push('/(tabs)/scan')}
          >
            <Text style={styles.scanCtaText}>Scan storage</Text>
          </Pressable>
          {hasScanData && (
            <View style={styles.recommendations}>
              <Text style={styles.sectionTitle}>Smart recommendations</Text>
              {junkSummary && junkSummary.totalBytes > 0 && (
                <RecommendationCard
                  icon="🧹"
                  title={`${formatSize(junkSummary.totalBytes)} junk can be cleared`}
                  subtitle="Cache, logs, and temp files"
                  actionLabel="Clean junk"
                  onAction={() => router.push('/(tabs)/junk')}
                />
              )}
              {duplicateGroups.length > 0 && (
                <RecommendationCard
                  icon="📋"
                  title={`${duplicateGroups.length} duplicate groups wasting ${formatSize(duplicateGroups.reduce((a, g) => a + g.wastedSize, 0))}`}
                  subtitle="Keep one, remove the rest"
                  actionLabel="View duplicates"
                  onAction={() => router.push('/(tabs)/duplicates')}
                />
              )}
              {largeFiles.length > 0 && (
                <RecommendationCard
                  icon="📁"
                  title={`${largeFiles.length} large files (>10 MB)`}
                  subtitle="Review and delete if not needed"
                  actionLabel="View large files"
                  onAction={() => router.push('/(tabs)/large-files')}
                />
              )}
            </View>
          )}
        </>
      ) : (
        <View style={styles.loading}>
          <Text style={styles.loadingText}>Loading storage info…</Text>
          <Pressable style={styles.scanCta} onPress={() => load()}>
            <Text style={styles.scanCtaText}>Retry</Text>
          </Pressable>
        </View>
      )}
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
  summary: {
    marginTop: 8,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  scanCta: {
    marginTop: 24,
    backgroundColor: COLORS.tint,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  scanCtaPressed: {
    opacity: 0.9,
  },
  scanCtaText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
  recommendations: {
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    fontSize: 15,
    color: COLORS.textSecondary,
  },
});
