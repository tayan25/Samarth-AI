const general = ["requirements", "copies", "review"];
const credit = "https://www.jansamarth.in/";
export const programs = {
  pmkisan: {
    url: "https://pmkisan.gov.in/",
    portal: "PM-KISAN",
    items: ["aadhaar", "mobile", "land", "bank"],
  },
  mudra: {
    url: credit,
    portal: "JanSamarth",
    items: ["identity", "address", "proposal", "bank"],
  },
  scheme: {
    url: "https://www.myscheme.gov.in/",
    portal: "myScheme",
    items: general,
  },
  loan: { url: credit, portal: "JanSamarth", items: general },
};
export function suggestedProgram(messages, fallback) {
  for (const message of [...messages].reverse()) {
    if (message.role === "user") continue;
    const sources = (message.evidence ?? []).flatMap(
      (item) => item.sources ?? [],
    );
    const text = [
      message.text,
      ...sources.map((s) => s.name + " " + s.url),
    ].join(" ");
    const pm = /pm[\s-]*kisan|पीएम[ -]*किसान|পিএম[ -]*কিসান/i.test(text);
    const mudra = /\b(mudra|pmmy)\b|मुद्रा|মুদ্রা/i.test(text);
    if (pm !== mudra) return pm ? "pmkisan" : "mudra";
    if (text.trim()) return fallback;
  }
  return fallback;
}
export function labels(t) {
  return {
    pmkisan: "PM-KISAN",
    mudra: "MUDRA · PMMY",
    scheme: t("Other") + " · " + t("Government schemes"),
    loan: t("Other") + " · " + t("Farm loans"),
    aadhaar: t("Aadhaar card"),
    mobile: t("Mobile number"),
    land: t("Land records"),
    bank: t("Bank details"),
    identity: t("Identity proof"),
    address: t("Address proof"),
    proposal: t("Business proposal"),
    requirements: t("Check the official document list"),
    copies: t("Collect the documents"),
    review: t("Review the application"),
    preparing: t("Preparing"),
    submitted: t("Submitted by me"),
    closed: t("Closed by me"),
  };
}
export function due(rows, today) {
  return rows.filter(
    (row) => row.stage !== "closed" && row.remind_on && row.remind_on <= today,
  );
}
