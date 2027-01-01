export function verdictDisplay(res) {
  if (!res) return null;
  if (res.status === 'mismatch') return { label: 'Mismatch', variant: 'err' };
  if (res.status === 'compatible') {
    if (res.warnings?.length > 0) return { label: 'Warn', variant: 'warn' };
    return { label: 'Fits', variant: 'ok' };
  }
  if (res.status === 'no_known_conflicts') return { label: 'Partial check', variant: '' };
  return { label: 'Unknown', variant: '' };
}
