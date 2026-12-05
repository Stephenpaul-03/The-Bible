import React from 'react';
import { View } from 'react-native';

/** Explicit rows avoid fractional widths wrapping the final cell onto a new line. */
export function EqualColumnGrid<T>({ items, columns, gap = 10, keyExtractor, renderItem }: {
  items: readonly T[];
  columns: number;
  gap?: number;
  keyExtractor: (item: T) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
}) {
  const count = Math.max(1, Math.floor(columns));
  const rows = [];
  for (let start = 0; start < items.length; start += count) {
    const row = items.slice(start, start + count);
    rows.push(<View key={keyExtractor(row[0])} style={{ flexDirection: 'row', gap, alignItems: 'stretch' }}>
      {Array.from({ length: count }, (_, index) => <View key={index < row.length ? keyExtractor(row[index]) : `empty-${index}`} pointerEvents={index < row.length ? 'auto' : 'none'} style={{ flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
        {index < row.length ? renderItem(row[index], start + index) : null}
      </View>)}
    </View>);
  }
  return <View style={{ gap, width: '100%' }}>{rows}</View>;
}
