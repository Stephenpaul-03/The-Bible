export function expandingTabWeight(progress: number, index: number) {
  'worklet';
  return Math.max(0, 1 - Math.abs(progress - index));
}
/** A single timeline conserves the row width while selection moves between cells. */
export function expandingTabGeometry(width: number, count: number, progress: number, index: number, gap = 6, collapsed = 48) {
  'worklet';
  const closed = Math.min(collapsed, Math.max(0, (width - (count - 1) * gap) / count));
  const expanded = Math.max(closed, width - (count - 1) * (closed + gap));
  let left = 0;
  for (let i = 0; i < index; i++) left += closed + (expanded - closed) * expandingTabWeight(progress, i) + gap;
  return { left, width: closed + (expanded - closed) * expandingTabWeight(progress, index), labelWidth: Math.max(0, expanded - 52) };
}
