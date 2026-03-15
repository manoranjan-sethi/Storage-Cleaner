import React from 'react';
import { View, Text, StyleSheet, ScrollView, Linking, Platform } from 'react-native';
import { useStorageStore } from '@/store/storageStore';
import { COLORS } from '@/constants/Colors';
import { formatSize } from '@/utils/sizeFormatter';

export default function AppsScreen() {
  const appStorageList = useStorageStore((s) => s.appStorageList);

  const openAppSettings = (_packageName: string) => {
    if (Platform.OS === 'android') {
      Linking.openURL('package:' + _packageName).catch(() => {
        Linking.openSettings?.();
      });
    } else {
      Linking.openSettings?.();
    }
  };

  if (appStorageList.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>App storage</Text>
        <Text style={styles.emptySubtitle}>
          On Android, app storage breakdown can be viewed in Settings → Apps. This list will show installed apps and their storage when supported by the device.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Storage by app</Text>
      {appStorageList
        .sort((a, b) => b.totalSize - a.totalSize)
        .map((app) => (
          <View key={app.packageName} style={styles.card}>
            <View style={styles.cardRow}>
              <Text style={styles.appName}>{app.name}</Text>
              <Text style={styles.appSize}>{formatSize(app.totalSize)}</Text>
            </View>
            <View style={styles.breakdown}>
              <Text style={styles.breakdownText}>
                App: {formatSize(app.appSize)} · Cache: {formatSize(app.cacheSize)} · Data: {formatSize(app.dataSize)}
              </Text>
            </View>
            <Text
              style={styles.settingsLink}
              onPress={() => openAppSettings(app.packageName)}
            >
              Open in Settings
            </Text>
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
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  appSize: {
    fontSize: 15,
    color: COLORS.tint,
    fontWeight: '500',
  },
  breakdown: {
    marginTop: 6,
  },
  breakdownText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  settingsLink: {
    marginTop: 10,
    fontSize: 14,
    color: COLORS.tint,
    fontWeight: '500',
  },
  empty: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 12,
    lineHeight: 22,
  },
});
