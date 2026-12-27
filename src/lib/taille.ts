const formatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** Taille lisible d'un fichier : « 850 Ko », « 12,4 Mo ». */
export function formatSize(bytes: number): string {
  const units = ["Ko", "Mo", "Go"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${formatter.format(Math.max(value, 0.1))}\u00a0${units[unit]}`;
}
