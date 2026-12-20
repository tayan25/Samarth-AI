// Decimal blocks for the scripts used by the language picker.
const zeros = [
  0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xabf0,
];
export function digitsOnly(text) {
  return Array.from(text, (c) => {
    const code = c.codePointAt(0);
    const zero = zeros.find((n) => code >= n && code < n + 10);
    return zero === undefined ? c : String(code - zero);
  }).join("");
}
export function mobileNumber(value) {
  const number = digitsOnly(value).replace(/[\s()-]/g, "");
  return /^(?:\+?91|0)?([6-9]\d{9})$/.exec(number)?.[1] || "";
}
export function fillCode(previous, index, value) {
  const text = digitsOnly(value).replace(/[\s-]/g, "");
  if (!/^\d{0,6}$/.test(text)) return null;
  const start = text.length === 6 ? 0 : index;
  if (start + text.length > 6) return null;
  const next = [...previous];
  next.splice(start, text.length || 1, ...(text || [""]));
  return { next, focus: Math.min(5, start + text.length) };
}
