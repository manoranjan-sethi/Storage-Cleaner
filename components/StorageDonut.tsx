import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';
import type { CategoryBreakdown } from '@/store/storageStore';
import { COLORS } from '@/constants/Colors';
import { formatSize } from '@/utils/sizeFormatter';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SIZE = 160;
const STROKE = 20;
const R = (SIZE - STROKE) / 2;
const CX = SIZE / 2;
const CY = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

export function StorageDonut({
  totalBytes,
  freeBytes,
  categories,
  animated = true,
}: {
  totalBytes: number;
  freeBytes: number;
  categories: CategoryBreakdown[];
  animated?: boolean;
}) {
  const usedBytes = Math.max(0, totalBytes - freeBytes);
  const progress = useSharedValue(animated ? 0 : 1);

  useEffect(() => {
    progress.value = withTiming(1, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [animated, progress]);

  const colorMap: Record<string, string> = {
    apps: COLORS.apps,
    photos: COLORS.photos,
    videos: COLORS.videos,
    audio: COLORS.audio,
    documents: COLORS.documents,
    downloads: COLORS.downloads,
    cache: COLORS.cache,
    system: COLORS.system,
    other: COLORS.other,
  };

  const segments = categories.filter((c) => c.size > 0);
  const totalUsed = segments.reduce((a, c) => a + c.size, 0) || usedBytes || 1;

  let offset = 0;
  const segmentProps = segments.map((seg) => {
    const ratio = seg.size / totalUsed;
    const strokeLength = ratio * CIRCUMFERENCE;
    const strokeOffset = offset;
    offset += strokeLength;
    return {
      category: seg.category,
      label: seg.label,
      size: seg.size,
      strokeLength,
      strokeOffset,
      color: colorMap[seg.category] ?? COLORS.other,
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <Circle
          cx={CX}
          cy={CY}
          r={R}
          stroke={COLORS.surfaceElevated}
          strokeWidth={STROKE}
          fill="transparent"
        />
        {segmentProps.map((seg) => (
          <AnimatedDonutSegment
            key={seg.category}
            circumference={CIRCUMFERENCE}
            strokeLength={seg.strokeLength}
            strokeOffset={seg.strokeOffset}
            color={seg.color}
            progress={progress}
            animated={animated}
          />
        ))}
      </Svg>
      <View style={styles.centerLabel}>
        <Text style={styles.usedLabel}>Used</Text>
        <Text style={styles.usedValue}>{formatSize(usedBytes)}</Text>
        <Text style={styles.freeLabel}>Free {formatSize(freeBytes)}</Text>
      </View>
      <View style={styles.legend}>
        {segmentProps.slice(0, 6).map((seg) => (
          <View key={seg.category} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
            <Text style={styles.legendText} numberOfLines={1}>
              {seg.label} {formatSize(seg.size)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function AnimatedDonutSegment({
  circumference,
  strokeLength,
  strokeOffset,
  color,
  progress,
  animated,
}: {
  circumference: number;
  strokeLength: number;
  strokeOffset: number;
  color: string;
  progress: SharedValue<number>;
  animated: boolean;
}) {
  const animatedProps = useAnimatedProps(() => {
    const len = animated ? progress.value * strokeLength : strokeLength;
    const dashOffset = circumference - len + strokeOffset;
    return { strokeDashoffset: dashOffset };
  });
  return (
    <AnimatedCircle
      cx={CX}
      cy={CY}
      r={R}
      stroke={color}
      strokeWidth={STROKE}
      fill="transparent"
      strokeDasharray={`${strokeLength} ${circumference}`}
      animatedProps={animatedProps}
      strokeLinecap="round"
      transform={`rotate(-90 ${CX} ${CY})`}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  centerLabel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  usedLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  usedValue: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  freeLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  legend: {
    marginTop: 16,
    width: '100%',
    maxWidth: 260,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
});
