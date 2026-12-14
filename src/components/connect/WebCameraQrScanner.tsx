import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import jsQR from 'jsqr';
import { X } from 'lucide-react-native';
import { colors, fonts, radii, spacing } from '../../theme/theme';
import { CornerBrackets } from '../ui';

interface WebCameraQrScannerProps {
  onBarcodeScanned: (result: { data: string }) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

const SCAN_INTERVAL_MS = 160;

/**
 * Live Web Camera QR Scanner using `navigator.mediaDevices.getUserMedia` + offscreen canvas + `jsQR`.
 * Enables real-time webcam / mobile browser QR scanning on Expo Web.
 */
export function WebCameraQrScanner({
  onBarcodeScanned,
  onError,
  onClose,
}: WebCameraQrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onScannedRef = useRef(onBarcodeScanned);
  const onErrorRef = useRef(onError);
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    onScannedRef.current = onBarcodeScanned;
  }, [onBarcodeScanned]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let lastScanAt = 0;

    const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true }) ?? null;

    const stopStream = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        stream = null;
      }
    };

    const scanLoop = () => {
      if (!active) return;
      const now = Date.now();
      const video = videoRef.current;

      if (
        video &&
        canvas &&
        ctx &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        now - lastScanAt >= SCAN_INTERVAL_MS
      ) {
        lastScanAt = now;
        const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
        const w = Math.max(1, Math.round(video.videoWidth * scale));
        const h = Math.max(1, Math.round(video.videoHeight * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.drawImage(video, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const code = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
        if (code?.data) {
          onScannedRef.current({ data: code.data });
        }
      }

      rafId = requestAnimationFrame(scanLoop);
    };

    const startCamera = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        onErrorRef.current('Camera API is not available in this browser.');
        return;
      }

      try {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (!active) {
          stopStream();
          return;
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.setAttribute('playsinline', 'true');
          await video.play().catch(() => {});
        }
        setStarting(false);
        rafId = requestAnimationFrame(scanLoop);
      } catch {
        if (active) {
          onErrorRef.current('Camera access denied or no camera detected.');
        }
      }
    };

    startCamera();

    return () => {
      active = false;
      stopStream();
    };
  }, []);

  return (
    <View style={styles.root}>
      {React.createElement('video', {
        ref: videoRef,
        autoPlay: true,
        playsInline: true,
        muted: true,
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        },
      })}

      {/* Celestial Reticle Overlay */}
      <View pointerEvents="none" style={styles.reticleOverlay}>
        {starting ? (
          <ActivityIndicator size="small" color={colors.accentCyan} />
        ) : (
          <>
            <View style={styles.reticleWindow}>
              <CornerBrackets color={colors.nodeSelected} size={18} inset={0} />
            </View>
            <Text style={styles.reticleHint}>ALIGN QR CODE INSIDE FRAME</Text>
          </>
        )}
      </View>

      {/* Stop Camera Button */}
      <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
        <X size={15} color={colors.textPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.bgObsidian,
  },
  reticleOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: 'rgba(11, 16, 27, 0.22)',
  },
  reticleWindow: {
    width: 156,
    height: 156,
    position: 'relative',
  },
  reticleHint: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.textPrimary,
    backgroundColor: 'rgba(11, 16, 27, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.xs,
  },
  closeBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderPearlescent,
    backgroundColor: 'rgba(11, 16, 27, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});
