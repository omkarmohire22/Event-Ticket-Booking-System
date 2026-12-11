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
