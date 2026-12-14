import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radii } from '../../theme/theme';

interface OrbitalAvatarProps {
  name: string;
  photoUrl?: string;
  size?: number;
  ringColor?: string;
  ringWidth?: number;
}

function getInitials(name: string): string {
  const parts = name.normalize('NFC').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NW';
  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');
  }
  const first = Array.from(parts[0])[0] ?? '';
  const last = Array.from(parts[parts.length - 1])[0] ?? '';
  return `${first}${last}`.toLocaleUpperCase('tr-TR');
}

/**
 * Circular orbital planet avatar node (sole approved circle exception per GEMINI.md).
 */
export function OrbitalAvatar({
  name,
  photoUrl,
  size = 48,
  ringColor = colors.borderTitanium,
  ringWidth = 1.5,
}: OrbitalAvatarProps) {
  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radii.orbitalCircle,
          borderColor: ringColor,
          borderWidth: ringWidth,
        },
      ]}
    >
      {photoUrl ? (
        <Image
          source={{ uri: photoUrl }}
          style={{ width: size - ringWidth * 2, height: size - ringWidth * 2, borderRadius: radii.orbitalCircle }}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.max(11, Math.round(size * 0.32)) }]}>
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgCarbon,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    fontFamily: fonts.heading,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
});
