import { useCallback, useState } from 'react';
import {
  captureBusinessCardImage,
  pickBusinessCardImage,
  scanBusinessCardWithOCR,
} from '../services/ocrService';
import { OCRBusinessCardResult } from '../types/models';

/**
 * Hook for scanning business cards and event name badges via Camera/Gallery + OCR.space API.
 */
export function useOCRScanner() {
  const [scanning, setScanning] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [result, setResult] = useState<OCRBusinessCardResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runOCR = useCallback(async (uri: string) => {
    setImageUri(uri);
    setScanning(true);
    setError(null);
    try {
      const parsed = await scanBusinessCardWithOCR(uri);
      setResult(parsed);
      return parsed;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OCR scanning failed.';
      setError(msg);
      return null;
    } finally {
      setScanning(false);
    }
  }, []);

  const scanFromCamera = useCallback(async () => {
    setError(null);
    try {
      const uri = await captureBusinessCardImage();
      if (!uri) return null;
      return runOCR(uri);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Camera error.');
      return null;
    }
  }, [runOCR]);

  const scanFromGallery = useCallback(async () => {
    setError(null);
    try {
      const uri = await pickBusinessCardImage();
      if (!uri) return null;
      return runOCR(uri);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gallery error.');
      return null;
    }
  }, [runOCR]);

  const reset = useCallback(() => {
    setImageUri(null);
    setResult(null);
    setError(null);
    setScanning(false);
  }, []);

  return {
    scanning,
    imageUri,
    result,
    error,
    scanFromCamera,
    scanFromGallery,
    reset,
  };
}
