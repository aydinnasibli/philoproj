/** About how long a text takes to read, at 250 words a minute: "12 min", "15 hours". */
export function readingTime(words: number): string {
  const minutes = words / 250;
  if (minutes < 55) return `${Math.max(1, Math.round(minutes))} min`;
  const hours = Math.round(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}
