export function formatUnixTimeInTimeZone(
  timestamp: number,
  timezone: string,
  locale = "en-PH",
): string {
  if (!Number.isSafeInteger(timestamp) || timestamp <= 0) return "—";

  try {
    return new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: timezone,
    }).format(new Date(timestamp * 1_000));
  } catch {
    return "—";
  }
}
