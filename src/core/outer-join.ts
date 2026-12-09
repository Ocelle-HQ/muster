/** Full outer join in UTF-16 code-unit order. Keep every occurrence of a key. */
export function outerJoin<T>(base: readonly T[], head: readonly T[], keyOf: (value: T) => string) {
  const rows = new Map<string, { key: string; base: T[]; head: T[] }>();
  function add(values: readonly T[], side: "base" | "head") {
    for (const value of values) {
      const key = keyOf(value);
      const row = rows.get(key) ?? { key, base: [], head: [] };
      row[side].push(value);
      rows.set(key, row);
    }
  }
  add(base, "base");
  add(head, "head");
  return [...rows.values()].sort((a, b) => a.key < b.key ? -1 : Number(a.key > b.key));
}
