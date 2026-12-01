export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
    return '—';
  }
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) {
    return `${s} s`;
  }
  const hours = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hours > 0) {
    return `${hours} h ${mins.toString().padStart(2, '0')} min ${rem.toString().padStart(2, '0')} s`;
  }
  return `${mins} min ${rem.toString().padStart(2, '0')} s`;
}
