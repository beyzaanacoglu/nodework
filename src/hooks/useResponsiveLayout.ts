import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme/theme';

const TAB_BAR_HEIGHT = 66;
const MAX_CONTENT_WIDTH = 680;

export interface ResponsiveLayout {
  windowWidth: number;
  windowHeight: number;
  isNarrow: boolean;
  isCompact: boolean;
  isWide: boolean;
  horizontalPadding: number;
  topHeaderPadding: number;
  contentMaxWidth: number;
  availableContentWidth: number;
  availableViewportHeight: number;
  tabScrollBottomPadding: number;
  screenScrollBottomPadding: number;
  displayFontSize: number;
  h1FontSize: number;
  h2FontSize: number;
}

/**
 * Shared viewport & typography layout metrics backed by `useWindowDimensions()`
 * and `useSafeAreaInsets()`. Ensures zero horizontal/vertical text clipping
 * from narrow 320px-375px mobile frames up to desktop web viewports.
 */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const isNarrow = windowWidth < 360;
    const isCompact = windowWidth < 380;
    const isWide = windowWidth >= 768;
    const horizontalPadding = isNarrow ? spacing.sm + 4 : isCompact ? spacing.md : spacing.lg;
    const topHeaderPadding = 12;
    const contentMaxWidth = Math.min(windowWidth, MAX_CONTENT_WIDTH);
    const availableContentWidth = Math.max(260, contentMaxWidth - horizontalPadding * 2);
    const availableViewportHeight = Math.max(
      360,
      windowHeight - insets.top - insets.bottom - TAB_BAR_HEIGHT
    );

    const displayFontSize = isNarrow ? 24 : isCompact ? 26 : 30;
    const h1FontSize = isNarrow ? 19 : isCompact ? 21 : 24;
    const h2FontSize = isNarrow ? 16 : isCompact ? 17 : 19;

    return {
      windowWidth,
      windowHeight,
      isNarrow,
      isCompact,
      isWide,
      horizontalPadding,
      topHeaderPadding,
      contentMaxWidth,
      availableContentWidth,
      availableViewportHeight,
      tabScrollBottomPadding: TAB_BAR_HEIGHT + insets.bottom + spacing.xl,
      screenScrollBottomPadding: insets.bottom + spacing.xl,
      displayFontSize,
      h1FontSize,
      h2FontSize,
    };
  }, [windowWidth, windowHeight, insets.top, insets.bottom]);
}
