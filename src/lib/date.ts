const formatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Dakar",
});

export function formatDate(iso: string): string {
  return formatter.format(new Date(iso));
}
