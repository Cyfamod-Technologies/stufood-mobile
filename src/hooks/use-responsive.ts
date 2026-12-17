import { useWindowDimensions } from "react-native";

/** Window width (dp) from which the layout switches to the tablet variant. */
export const TABLET_MIN_WIDTH = 600;
/** Content width from which card lists switch to a two-column grid. */
export const GRID_MIN_WIDTH = 700;

/**
 * Max width of the centred content column on tablets, in dp.
 * - `form`: auth, setup and other single-task form screens.
 * - `content`: everything else (lists, details, dashboards).
 */
export const CONTENT_MAX_WIDTH = {
  form: 520,
  content: 840,
} as const;

export type ContentSize = keyof typeof CONTENT_MAX_WIDTH;

/**
 * Breakpoints from the live window size, so it follows rotation and iPad /
 * Android split view and Slide Over (a half-width window is a phone layout).
 * Phones are below `TABLET_MIN_WIDTH` in portrait, so they never take a tablet
 * branch.
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= TABLET_MIN_WIDTH;
  return {
    width,
    height,
    isTablet,
    isLandscape: width > height,
    /** Columns for card/dish grids: 1 on phones, 2 once there is room. */
    columns: width >= GRID_MIN_WIDTH ? 2 : 1,
    /** Width of the content column for a size (the window if it is narrower). */
    contentWidth: (size: ContentSize = "content") =>
      Math.min(width, CONTENT_MAX_WIDTH[size]),
  };
}
