import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { ScanProgress } from '@/components/ScanProgress';
import { useStorageStore } from '@/store/storageStore';
import { useStorageScan } from '@/hooks/useStorageScan';
import { COLORS } from '@/constants/Colors';

export default function ScanScreen() {
  const runScan = useStorageScan();
  const isScanning = useStorageStore((s) => s.isScanning);
  const scanProgress = useStorageStore((s) => s.scanProgress);
  const scanFileCount = useStorageStore((s) => s.scanFileCount);
  const scanError = useStorageStore((s) => s.scanError);

  const handleScan = () => {
    if (isScanning) return;
    runScan.runScan();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Deep scan</Text>
      <Text style={styles.subtitle}>
        Scans photos & videos (media library), Downloads, DCIM, WhatsApp, Telegram, and all accessible folders. Grant storage permission when prompted for a full-device scan.
      </Text>
      {isScanning && (
        <View style={styles.progressBox}>
          <ScanProgress
            progress={scanProgress}
            fileCount={scanFileCount}
            error={scanError}
          />
        </View>
      )}
      <Pressable
        onPress={handleScan}
        disabled={isScanning}
        style={({ pressed }) => [
          styles.button,
          isScanning && styles.buttonDisabled,
          pressed && !isScanning && styles.buttonPressed,
        ]}
      >
        <Text style={styles.buttonText}>
          {isScanning ? 'Scanning…' : 'Start scan'}
        </Text>
      </Pressable>
      {!isScanning && scanFileCount > 0 && (
        <Text style={styles.hint}>
          Last scan found {scanFileCount.toLocaleString()} files. Run again to refresh.
        </Text>
      )}
      <View style={styles.quickLinks}>
        <Pressable
          style={styles.link}
          onPress={() => router.push('/(tabs)/junk')}
        >
          <Text style={styles.linkText}>Junk files</Text>
        </Pressable>
        <Pressable
          style={styles.link}
          onPress={() => router.push('/(tabs)/large-files')}
        >
          <Text style={styles.linkText}>Large files</Text>
        </Pressable>
        <Pressable
          style={styles.link}
          onPress={() => router.push('/(tabs)/duplicates')}
        >
          <Text style={styles.linkText}>Duplicates</Text>
        </Pressable>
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
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 8,
    lineHeight: 20,
  },
  progressBox: {
    marginTop: 24,
    padding: 16,
    backgroundColor: COLORS.card,
    borderRadius: 12,
  },
  button: {
    marginTop: 24,
    backgroundColor: COLORS.tint,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.background,
  },
  hint: {
    marginTop: 12,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  quickLinks: {
    marginTop: 32,
    gap: 8,
  },
  link: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: 10,
  },
  linkText: {
    fontSize: 15,
    color: COLORS.tint,
    fontWeight: '500',
  },
});
