import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useStorageStore } from '@/store/storageStore';
import { useStorageOverview } from '@/hooks/useStorageScan';
import { COLORS } from '@/constants/Colors';
import { formatSize } from '@/utils/sizeFormatter';

const CHART_WIDTH = 300;
const CHART_HEIGHT = 120;
const PADDING = 20;

export default function HistoryScreen() {
  const { load } = useStorageOverview();
  const snapshots = useStorageStore((s) => s.snapshots);

  useEffect(() => {
    load();
  }, [load]);

  const points = snapshots.slice(0, 14).reverse();
  const maxUsed = Math.max(...points.map((p) => p.usedBytes), 1);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Storage over time</Text>
      <Text style={styles.subtitle}>
        Snapshots are saved after each scan. Helps you see what’s filling storage.
      </Text>
      {points.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No history yet</Text>
          <Text style={styles.emptyHint}>Run a scan to record the first snapshot.</Text>
        </View>
      ) : (
        <View style={styles.chartWrap}>
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            {points.map((p, i) => {
              const x = PADDING + (i / Math.max(1, points.length - 1)) * (CHART_WIDTH - 2 * PADDING);
              const y = CHART_HEIGHT - PADDING - (p.usedBytes / maxUsed) * (CHART_HEIGHT - 2 * PADDING);
              return (
                <React.Fragment key={p.timestamp}>
                  <Circle cx={x} cy={y} r={4} fill={COLORS.tint} />
                  {i > 0 && (
                    <Line
                      x1={PADDING + ((i - 1) / Math.max(1, points.length - 1)) * (CHART_WIDTH - 2 * PADDING)}
                      y1={CHART_HEIGHT - PADDING - (points[i - 1].usedBytes / maxUsed) * (CHART_HEIGHT - 2 * PADDING)}
                      x2={x}
                      y2={y}
                      stroke={COLORS.tint}
                      strokeWidth={2}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </Svg>
          <View style={styles.legend}>
            <Text style={styles.legendLabel}>Used</Text>
            <Text style={styles.legendValue}>
              {points.length > 0 ? formatSize(points[points.length - 1].usedBytes) : '—'}
            </Text>
          </View>
        </View>
      )}
      <View style={styles.list}>
        {snapshots.slice(0, 10).map((s) => (
          <View key={s.timestamp} style={styles.row}>
            <Text style={styles.rowDate}>
              {new Date(s.timestamp).toLocaleString(undefined, {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </Text>
            <Text style={styles.rowUsed}>{formatSize(s.usedBytes)} used</Text>
            <Text style={styles.rowFree}>{formatSize(s.freeBytes)} free</Text>
          </View>
        ))}
      </View>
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
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 24,
  },
  chartWrap: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
    alignItems: 'center',
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  legendLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  legendValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  list: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 12,
  },
  rowDate: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  rowUsed: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  rowFree: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  empty: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  emptyHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
  },
});
