/** Local-time Christmas window: Dec 1 through Jan 6 inclusive. */
export function isHolidaySeason(date: Date): boolean {
  if (Number.isNaN(date.getTime())) return false;
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 11) return day >= 1;
  return month === 0 && day <= 6;
}
