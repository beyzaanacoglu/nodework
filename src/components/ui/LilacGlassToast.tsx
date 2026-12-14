import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import { colors, fonts, spacing } from '../../theme/theme';

interface LilacGlassToastProps {
  visible: boolean;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
  onDismiss: () => void;
}

/**
 * 3D Architectural Lilac Glass-Block Toast Notification:
 * - Soft Lavender / Lilac (#C4B5FD) bevel & optical orbit dot
 * - Frosted dark-lilac glass (rgba(34, 28, 52, 0.82), BlurView intensity 45)
 * - 5000ms auto-dismiss timer with clean unmount/manual-close timeout cleanup
 * - Tappable close (×) button on the far right
 */
export function LilacGlassToast({
  visible,
  message,
  actionLabel,
  onAction,
  durationMs = 5000,
  onDismiss,
}: LilacGlassToastProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!visible) {
      opacity.setValue(0);
      translateY.setValue(16);
      return;
    }

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();

    timerRef.current = setTimeout(() => {
      onDismiss();
    }, durationMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [visible, message, durationMs, onDismiss, opacity, translateY]);

  if (!visible || !message) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={styles.outerBrick}>
        <BlurView tint="dark" intensity={45} style={StyleSheet.absoluteFill} />
        <View style={styles.innerChamber}>
          {/* Left 3-layer lilac optical orbit dot */}
          <View style={styles.dotGlow}>
            <View style={styles.dotHalo}>
              <View style={styles.dotCore} />
            </View>
          </View>

          {/* Crisp lavender-white message text (max 2 lines) */}
          <Text style={styles.message} numberOfLines={2}>
            {message}
          </Text>

          {/* Optional Direct Action Pill (e.g. OPEN CHAT) */}
          {actionLabel && onAction ? (
            <Pressable
              onPress={() => {
                if (timerRef.current) {
                  clearTimeout(timerRef.current);
                  timerRef.current = null;
                }
                onDismiss();
                onAction();
              }}
              style={({ pressed }) => [styles.actionPill, pressed && { opacity: 0.72 }]}
              accessibilityRole="button"
            >
              <Text style={styles.actionPillText}>{actionLabel}</Text>
            </Pressable>
          ) : null}

          {/* Right Close (×) Button */}
          <Pressable
            onPress={() => {
              if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
              }
              onDismiss();
            }}
            hitSlop={10}
            style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.65 }]}
            accessibilityRole="button"
            accessibilityLabel="Dismiss notification"
          >
            <X size={15} color="#E9D5FF" />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    zIndex: 999,
  },
  outerBrick: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(196, 181, 253, 0.45)',
    backgroundColor: 'rgba(34, 28, 52, 0.82)',
    padding: 2.5,
    overflow: 'hidden',
    shadowColor: '#C4B5FD',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  innerChamber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(245, 243, 255, 0.14)',
    backgroundColor: 'rgba(34, 28, 52, 0.68)',
    paddingVertical: 12,
    paddingHorizontal: 13,
  },
  dotGlow: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.nodeDefaultGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotHalo: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.nodeDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCore: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.nodeCore,
  },
  message: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 17,
    color: '#F5F3FF',
  },
  actionPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 183, 0.5)',
    backgroundColor: 'rgba(110, 231, 183, 0.16)',
  },
  actionPillText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 0.6,
    color: '#6EE7B7',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(196, 181, 253, 0.30)',
    backgroundColor: 'rgba(196, 181, 253, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
