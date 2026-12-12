export function formatDate(value: string, includeTime = true): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  return new Intl.DateTimeFormat(
    "en-US",
    includeTime
      ? {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }
      : { month: "short", day: "numeric", year: "numeric" },
  ).format(date);
}

export function formatRelativeStart(value: string, now = Date.now()): string {
  const startsAt = new Date(value).getTime();
  const difference = startsAt - now;
  if (!Number.isFinite(startsAt) || difference <= 0) return "";

  const minutes = Math.ceil(difference / 60_000);
  if (minutes < 60) return `Starts in ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;

  const hours = Math.ceil(difference / 3_600_000);
  if (hours < 24) return `Starts in ${hours} ${hours === 1 ? "hour" : "hours"}`;

  const days = Math.ceil(difference / 86_400_000);
  return `Starts in ${days} ${days === 1 ? "day" : "days"}`;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function categoryClass(category: string): string {
  return ["concert", "conference", "sports", "theatre"].includes(
    category.toLowerCase(),
  )
    ? category.toLowerCase()
    : "concert";
}
