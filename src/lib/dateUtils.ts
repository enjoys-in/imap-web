import { format, formatDistanceToNowStrict, isToday, isThisYear } from 'date-fns';

export function formatDisplayDate(
  isoDate: string,
  mode: 'relative' | 'absolute' = 'relative'
): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    if (mode === 'absolute') {
      if (isToday(d)) return format(d, 'h:mm a');
      return format(d, 'M/d/yyyy');
    }
    if (isToday(d)) {
      const diffMs = Date.now() - d.getTime();
      if (diffMs >= 0 && diffMs < 6 * 3600_000) {
        return formatDistanceToNowStrict(d, { addSuffix: true });
      }
      return format(d, 'h:mm a');
    }
    if (isThisYear(d)) return format(d, 'EEE h:mm a');
    return format(d, 'M/d/yy');
  } catch {
    return '';
  }
}
