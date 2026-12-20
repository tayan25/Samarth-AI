export function formCommand(text, path, t) {
  const formId =
    path === "/loan-support"
      ? "loan"
      : path === "/start-business"
        ? "business"
        : null;
  if (!formId || !text) return false;
  const line = text
    .trim()
    .replace(/[.!?।]+$/u, "")
    .trim();
  const start = [
    "Help me fill this form",
    t("Help me fill this form"),
    formId === "loan"
      ? "Help me fill this loan form"
      : "Help me fill this business form",
    "फॉर्म भरने में मदद करें",
    "ফর্ম পূরণে সাহায্য করুন",
  ].some((v) => v.toLowerCase() === line.toLowerCase());
  const prefix = ["Answer", t("Answer"), "जवाब", "উত্তর"].find((v) =>
    line.toLowerCase().startsWith(v.toLowerCase() + " "),
  );
  if (!start && !prefix) return false;
  return !window.dispatchEvent(
    new CustomEvent("samarth-form", {
      cancelable: true,
      detail: {
        formId,
        start,
        answer: start ? "" : line.slice(prefix.length).trim(),
      },
    }),
  );
}
