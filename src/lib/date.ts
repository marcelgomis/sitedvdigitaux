const formatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Dakar",
});

export function formatDate(iso: string): string {
  return formatter.format(new Date(iso));
}

const withTime = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Dakar",
});

export function formatDateTime(iso: string): string {
  return withTime.format(new Date(iso));
}
