import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono';
import { colors } from '../theme/theme';
import { useAuthStore } from '../store/useAuthStore';
import { useNetworkStore } from '../store/useNetworkStore';
import { useThemeStore } from '../store/useThemeStore';
import { isSupabaseConfigured } from '../services/supabase';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_700Bold,
    JetBrainsMono_400Regular,
  });

  const router = useRouter();
  const segments = useSegments();

  const initialized = useAuthStore((s) => s.initialized);
  const profile = useAuthStore((s) => s.profile);
  const firebaseUser = useAuthStore((s) => s.firebaseUser);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const initAuthListener = useAuthStore((s) => s.initAuthListener);
  const enterDemoMode = useAuthStore((s) => s.enterDemoMode);
  const startSubscriptions = useNetworkStore((s) => s.startSubscriptions);
  const hydrateThemePref = useThemeStore((s) => s.hydrateThemePref);

  useEffect(() => {
    hydrateThemePref().catch(() => {});
  }, [hydrateThemePref]);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      // Automatically boot into Mock / Demo Telemetry Mode when Supabase .env keys aren't set yet
      enterDemoMode();
      return;
    }
    return initAuthListener();
  }, [initAuthListener, enterDemoMode]);

  useEffect(() => {
    if (isDemoMode || !firebaseUser?.id) return;
    return startSubscriptions(firebaseUser.id);
  }, [isDemoMode, firebaseUser?.id, startSubscriptions]);

  useEffect(() => {
    if (!fontsLoaded || !initialized) return;
    const isAuthenticated = Boolean(profile || firebaseUser || isDemoMode);
    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [fontsLoaded, initialized, profile, firebaseUser, isDemoMode, segments, router]);

  if (!fontsLoaded || !initialized) {
    return (
      <View style={styles.splash}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={colors.accentCyan} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bgObsidian },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="contact/[id]"
          options={{
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="chat/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="event-archive/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgObsidian,
  },
  splash: {
    flex: 1,
    backgroundColor: colors.bgObsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
