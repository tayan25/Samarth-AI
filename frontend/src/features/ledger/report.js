export function paise(value) {
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(value.trim());
  return match
    ? Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"))
    : 0;
}
export function summarize(rows) {
  const total = { expense: 0, sale: 0, net: 0 };
  const crops = new Map();
  for (const row of rows) {
    const crop = row.crop.normalize().trim().replace(/\s+/g, " ");
    const key = crop.toLowerCase();
    if (!crops.has(key)) crops.set(key, { crop, expense: 0, sale: 0, net: 0 });
    if (
      !["expense", "sale"].includes(row.kind) ||
      !Number.isSafeInteger(row.amount_paise) ||
      row.amount_paise <= 0
    )
      throw Error();
    for (const item of [total, crops.get(key)]) {
      item[row.kind] += row.amount_paise;
      if (!Number.isSafeInteger(item[row.kind])) throw Error();
      item.net = item.sale - item.expense;
    }
  }
  return { total, crops: [...crops.values()] };
}
export async function monthRows(db, owner, month) {
  const result = [];
  const end = new Date(month + "-01T00:00:00Z");
  end.setUTCMonth(end.getUTCMonth() + 1);
  for (;;) {
    const { data, error, count } = await db
      .from("farm_ledger")
      .select("*", { count: "exact" })
      .eq("user_id", owner)
      .gte("entry_day", month + "-01")
      .lt("entry_day", end.toISOString().slice(0, 10))
      .order("entry_day", { ascending: false })
      .order("id")
      .range(result.length, result.length + 499);
    if (error || !Array.isArray(data) || !Number.isInteger(count))
      throw Error();
    result.push(...data);
    if (
      result.length === count &&
      new Set(result.map((row) => row.id)).size === count
    )
      return result;
    if (!data.length || result.length >= count) throw Error();
  }
}
