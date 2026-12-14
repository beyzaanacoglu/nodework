import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme/theme';

const TAB_BAR_HEIGHT = 66;
const MAX_CONTENT_WIDTH = 680;

export interface ResponsiveLayout {
  windowWidth: number;
  windowHeight: number;
  isCompact: boolean;
  isWide: boolean;
  horizontalPadding: number;
  contentMaxWidth: number;
  availableContentWidth: number;
  availableViewportHeight: number;
  tabScrollBottomPadding: number;
  screenScrollBottomPadding: number;
}

/**
 * Shared viewport layout metrics backed by `useWindowDimensions()` and `useSafeAreaInsets()`.
 * Prevents horizontal edge clipping on narrow mobile frames (<= 375px), constrains wide web
 * layouts cleanly, and ensures scrollable content clears the bottom navigation bar.
 */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const isCompact = windowWidth <= 380;
    const isWide = windowWidth >= 768;
    const horizontalPadding = isCompact ? spacing.md : spacing.lg;
    const contentMaxWidth = Math.min(windowWidth, MAX_CONTENT_WIDTH);
    const availableContentWidth = Math.max(260, contentMaxWidth - horizontalPadding * 2);
    const availableViewportHeight = Math.max(
      360,
      windowHeight - insets.top - insets.bottom - TAB_BAR_HEIGHT
    );

    return {
      windowWidth,
      windowHeight,
      isCompact,
      isWide,
      horizontalPadding,
      contentMaxWidth,
      availableContentWidth,
      availableViewportHeight,
      tabScrollBottomPadding: TAB_BAR_HEIGHT + insets.bottom + spacing.xl,
      screenScrollBottomPadding: insets.bottom + spacing.xl,
    };
  }, [windowWidth, windowHeight, insets.top, insets.bottom]);
}
