import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { COLORS } from '@/constants/Colors';

export function ScanProgress({
  progress,
  fileCount,
  error,
}: {
  progress: number;
  fileCount: number;
  error: string | null;
}) {
  const width = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    width.value = withTiming(Math.min(1, Math.max(0, progress)), {
      duration: 300,
      easing: Easing.out(Easing.ease),
    });
  }, [progress, width]);

  useEffect(() => {
    if (error) return;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [error, pulse]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${width.value * 100}%`,
  }));

  const containerStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.track, containerStyle]}>
        <Animated.View style={[styles.bar, barStyle]} />
      </Animated.View>
      <Text style={styles.label}>
        {error
          ? error
          : `Scanning... ${fileCount.toLocaleString()} files found`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.tint,
  },
  label: {
    marginTop: 8,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});
