import { differenceInDays, type ISODate } from "./iso-date";

/** "Today", "Tomorrow", "In 5 days", "Yesterday", "3 days ago". */
export function relativeDayLabel(date: ISODate, today: ISODate): string {
  const days = differenceInDays(date, today);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}
