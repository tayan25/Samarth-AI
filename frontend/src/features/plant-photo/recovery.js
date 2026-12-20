const normalize = (value) =>
  value.trim().normalize().replace(/\s+/g, " ").toLowerCase();
export function cases(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = JSON.stringify([normalize(row.crop), normalize(row.plant)]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.values()].map((group) =>
    group.map((row, index) => {
      const previous = group[index + 1];
      const trend = !previous
        ? "First observation"
        : row.damage === previous.damage
          ? "No change in rating"
          : row.damage < previous.damage
            ? "Less damage reported"
            : "More damage reported";
      return { ...row, trend };
    }),
  );
}
