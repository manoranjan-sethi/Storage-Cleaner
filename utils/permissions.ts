import { Platform, Linking, Alert } from 'react-native';
import { PermissionsAndroid } from 'react-native';

const PERMISSION_DENIED_ALERT = () =>
  Alert.alert(
    'Storage access needed',
    'To scan all files (photos, videos, downloads, WhatsApp, etc.), allow "Files and media" → "Allow management of all files" in Settings.\n\nSettings → Apps → Storage Cleaner → Permissions',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open Settings', onPress: () => Linking.openSettings() },
    ]
  );

/**
 * Request storage permissions for full-device scan.
 * On Android 13+ requests READ_MEDIA_* ; on 10–12 requests READ_EXTERNAL_STORAGE.
 * Returns true if granted (or not Android), false if denied.
 */
export async function requestStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const apiLevel = Platform.Version as number;

  try {
    if (apiLevel >= 33) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      ]);
      const allGranted = Object.values(result).every(
        (s) => s === PermissionsAndroid.RESULTS.GRANTED
      );
      if (!allGranted) {
        PERMISSION_DENIED_ALERT();
        return false;
      }
      return true;
    }

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
    );
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      PERMISSION_DENIED_ALERT();
      return false;
    }
    return true;
  } catch {
    PERMISSION_DENIED_ALERT();
    return false;
  }
}

/**
 * Call this when you want to show the "grant All Files" instructions (e.g. when directory scan fails).
 */
export function showAllFilesAccessInstructions(): void {
  PERMISSION_DENIED_ALERT();
}
