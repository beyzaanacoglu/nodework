import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import { colors, glass, radii, spacing, typography } from '../../theme/theme';
import { CornerBrackets } from './CornerBrackets';

interface TelemetryModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  accent?: 'cyan' | 'crimson' | 'titanium';
  onClose: () => void;
  children: React.ReactNode;
}

export function TelemetryModal({
  visible,
  title,
  subtitle,
  accent = 'cyan',
  onClose,
  children,
}: TelemetryModalProps) {
  const { width, height } = useWindowDimensions();
  const bracketColor =
    accent === 'crimson'
      ? colors.accentCrimson
      : accent === 'cyan'
        ? colors.accentCyan
        : colors.borderTitanium;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <BlurView tint="dark" intensity={28} style={StyleSheet.absoluteFill} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              width: Math.min(width - spacing.lg * 2, 520),
              maxHeight: height * 0.85,
              alignSelf: 'center',
            },
          ]}
        >
          <BlurView
            tint={glass.blurTint}
            intensity={glass.modalIntensity}
            style={StyleSheet.absoluteFill}
          />
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={typography.h2}
                >
                  {title}
                </Text>
                {subtitle ? (
                  <Text style={[typography.telemetryLabel, { flexShrink: 1 }]}>{subtitle}</Text>
                ) : null}
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <X size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
            {children}
          </ScrollView>
          <CornerBrackets color={bracketColor} size={12} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 10, 14, 0.78)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    borderRadius: radii.md,
    borderWidth: glass.borderWidth,
    borderColor: colors.borderTitanium,
    overflow: 'hidden',
    backgroundColor: colors.surfaceGlass,
  },
  content: {
    padding: spacing.lg,
    backgroundColor: colors.surfaceGlass,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderTitanium,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderTitanium,
    backgroundColor: colors.bgCarbon,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
