import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { StellarTierId } from '../constants/stellarTiers';

const STORAGE_KEY = '@nodework_adaptive_tier_theme';

interface ThemePreferenceState {
  /**
   * Dual-Mode Theme Engine:
   * - false (default): Minimalist Neutral Pearl-Silver Glass across all screens
   * - true: Adaptive Stellar Tier Glow matching the user's current astrophysical rank
   */
  useAdaptiveTierTheme: boolean;
  /** Optional Demo Mode tier override for live presentation theme switching */
  demoPreviewTierId: StellarTierId | null;
  hydrated: boolean;
  hydrateThemePref: () => Promise<void>;
  setAdaptiveTierTheme: (enabled: boolean) => void;
  toggleAdaptiveTierTheme: () => void;
  setDemoPreviewTier: (tierId: StellarTierId | null) => void;
}

export const useThemeStore = create<ThemePreferenceState>((set, get) => ({
  useAdaptiveTierTheme: false,
  demoPreviewTierId: null,
  hydrated: false,

  hydrateThemePref: async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      set({
        useAdaptiveTierTheme: saved === 'true',
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setAdaptiveTierTheme: (enabled: boolean) => {
    set({ useAdaptiveTierTheme: enabled });
    AsyncStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false').catch(() => {});
  },

  toggleAdaptiveTierTheme: () => {
    const next = !get().useAdaptiveTierTheme;
    get().setAdaptiveTierTheme(next);
  },

  setDemoPreviewTier: (tierId: StellarTierId | null) => {
    if (tierId) {
      set({ demoPreviewTierId: tierId, useAdaptiveTierTheme: true });
      AsyncStorage.setItem(STORAGE_KEY, 'true').catch(() => {});
    } else {
      set({ demoPreviewTierId: null });
    }
  },
}));
