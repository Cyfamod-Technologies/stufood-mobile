import { Children, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import {
  CONTENT_MAX_WIDTH,
  useResponsive,
  type ContentSize,
} from "~/hooks/use-responsive";

/**
 * Style that centres content in a column of at most the size's max width. It is
 * `undefined` while the window is narrower than that (every phone), so nothing
 * changes there. Merge it into a ScrollView's `contentContainerStyle`.
 */
export function useColumnStyle(
  size: ContentSize = "content",
): ViewStyle | undefined {
  const { width } = useResponsive();
  const max = CONTENT_MAX_WIDTH[size];
  return width > max
    ? { width: "100%", maxWidth: max, alignSelf: "center" }
    : undefined;
}

interface ContentColumnProps {
  size?: ContentSize;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Centred, max-width column that fills the screen's height. */
export function ContentColumn({
  size = "content",
  children,
  style,
}: ContentColumnProps) {
  const column = useColumnStyle(size);
  if (!column) return <>{children}</>;
  return <View style={[{ flex: 1 }, column, style]}>{children}</View>;
}

interface ResponsiveGridProps {
  children: ReactNode;
  /** Override the column count (default: `useResponsive().columns`). */
  columns?: number;
  /** Space between columns (and between rows unless `rowGap` is set). */
  gap?: number;
  rowGap?: number;
}

/**
 * Lays children out in equal-width columns when there is room (tablets), and
 * renders them untouched on phones so the parent's own gap/spacing applies.
 */
export function ResponsiveGrid({
  children,
  columns,
  gap = 12,
  rowGap = gap,
}: ResponsiveGridProps) {
  const auto = useResponsive().columns;
  const cols = columns ?? auto;
  const items = Children.toArray(children);
  if (cols <= 1 || items.length === 0) return <>{children}</>;

  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += cols) {
    rows.push(items.slice(i, i + cols));
  }
  return (
    <View style={{ gap: rowGap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: "row", gap }}>
          {Array.from({ length: cols }, (_, c) => (
            <View key={c} style={{ flex: 1, minWidth: 0 }}>
              {row[c] ?? null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * FlatList props for a grid that is one column on phones. Pass `key`,
 * `numColumns` and `columnWrapperStyle` to the list (the key remounts it when
 * rotation changes the column count) and wrap each item in `<GridCell>`.
 */
export function useGridList(gap = 12) {
  const { columns } = useResponsive();
  return {
    key: `columns-${columns}`,
    numColumns: columns,
    columnWrapperStyle: columns > 1 ? { gap } : undefined,
  };
}

/** Item wrapper for `useGridList`: equal-width cells; a no-op on phones. */
export function GridCell({ children }: { children: ReactNode }) {
  const { columns } = useResponsive();
  if (columns <= 1) return <>{children}</>;
  return (
    <View style={{ flex: 1, minWidth: 0, maxWidth: `${100 / columns}%` }}>
      {children}
    </View>
  );
}
