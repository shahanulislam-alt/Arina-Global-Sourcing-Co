const stable = (value: unknown): string => JSON.stringify(value, (_key, v) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);

/** Hides the app's built-in example rows. A row that was edited, or created by the user, is always kept. */
export function withoutSamples<T extends { id: string }>(rows: T[], samples: T[]): T[] {
  const known = new Map(samples.map((s) => [s.id, stable(s)]));
  return rows.filter((r) => known.get(r.id) !== stable(r));
}

export function loadRows<T extends { id: string }>(key: string, samples: T[]): T[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(rows) ? withoutSamples(rows as T[], samples) : [];
  } catch {
    return [];
  }
}
