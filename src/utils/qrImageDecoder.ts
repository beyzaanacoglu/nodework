import { Platform } from 'react-native';
import { scanFromURLAsync } from 'expo-camera';
import jsQR from 'jsqr';

const MAX_DECODE_DIMENSION = 1600;

/**
 * Decodes a QR code from a picked local/web image URI:
 * - Web: draws the image onto an offscreen canvas and runs `jsQR` (works across all browsers,
 *   including inverted dark-on-light and light-on-dark QR images).
 * - iOS / Android: uses `expo-camera`'s native `scanFromURLAsync`.
 */
export async function decodeQrFromImageUri(uri: string): Promise<string | null> {
  if (!uri) return null;

  if (Platform.OS === 'web') {
    return decodeQrOnWeb(uri);
  }

  try {
    const results = await scanFromURLAsync(uri, ['qr']);
    const first = results.find((r) => Boolean(r?.data));
    return first?.data ?? null;
  } catch {
    return null;
  }
}

function decodeQrOnWeb(uri: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || img.width;
        const naturalH = img.naturalHeight || img.height;
        if (!naturalW || !naturalH) {
          resolve(null);
          return;
        }

        const scale = Math.min(1, MAX_DECODE_DIMENSION / Math.max(naturalW, naturalH));
        const width = Math.max(1, Math.round(naturalW * scale));
        const height = Math.max(1, Math.round(naturalH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }

        // Fill white background first in case the uploaded QR PNG has transparency
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const imageData = ctx.getImageData(0, 0, width, height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        resolve(decoded?.data ?? null);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = uri;
  });
}
