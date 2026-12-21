/** Short avatar letters: "Mona Kamal" -> "MK", "Salma" -> "SA". */
export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .map((part) => Array.from(part)[0] ?? '');
  if (parts.length === 0) return '?';
  if (parts.length === 1) {
    const letters = Array.from(name.trim()).slice(0, 2).join('');
    return letters.toUpperCase();
  }
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  return `${first}${last}`.toUpperCase();
}
