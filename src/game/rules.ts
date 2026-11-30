export const TOTAL_DAYS = 7;

// Days show as two digits everywhere: DAY 01, On to Day 02
export function padDay(day: number) {
  return String(day).padStart(2, "0");
}
