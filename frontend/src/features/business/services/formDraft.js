export const forms = {
  loan: [
    {
      id: "loan-purpose",
      label: "What do you need the loan for?",
      placeholder: "Select a purpose",
      options: [
        "Starting a new business",
        "Expanding an existing business",
        "Buying equipment",
        "Working capital",
        "Agriculture / Farming",
        "Other",
      ],
      full: true,
      help: "Choose what the borrowed money will pay for.",
    },
    {
      id: "loan-amount",
      label: "Approximate loan amount",
      placeholder: "Select an amount",
      options: [
        "Below ₹50,000",
        "₹50,000 – ₹1 lakh",
        "₹1 lakh – ₹5 lakh",
        "₹5 lakh – ₹10 lakh",
        "Above ₹10 lakh",
      ],
      help: "Use the amount you want to borrow, in rupees.",
    },
    {
      id: "business-status",
      label: "Current business status",
      placeholder: "Select status",
      options: ["Planning to start", "Already running a business"],
      help: "Choose whether the business is already operating.",
    },
    {
      id: "business-type",
      label: "Business type",
      placeholder: "Select a type",
      options: [
        "Shop",
        "Food business",
        "Farming / Agriculture",
        "Service business",
        "Manufacturing",
        "Other",
      ],
      help: "Choose the main activity that earns money.",
    },
    {
      id: "location",
      label: "Location",
      placeholder: "Town / village, district, state",
      help: "Enter the town or village where you plan to work.",
    },
    {
      id: "existing-loan",
      label: "Do you have any existing loans?",
      placeholder: "Select an option",
      options: ["No", "Yes"],
      help: "Include loans you are still repaying.",
    },
    {
      id: "monthly-income",
      label: "Approximate monthly income",
      placeholder: "Select income range",
      options: [
        "No regular income yet",
        "Below ₹10,000",
        "₹10,000 – ₹25,000",
        "₹25,000 – ₹50,000",
        "Above ₹50,000",
      ],
      help: "Use your usual income for one month, not a yearly total.",
    },
    {
      id: "credit-history",
      label: "Do you know your credit score?",
      placeholder: "Select an option",
      options: [
        "Yes, I know my score",
        "No, I don't know",
        "I don't have a credit history",
      ],
      help: "Choose whether you know your score. Do not enter the number.",
    },
  ],
  business: [
    {
      id: "idea",
      label: "Business idea / What do you want to start?",
      placeholder: "e.g., small grocery shop, milk collection centre",
      full: true,
      help: "Describe what you plan to sell or provide.",
    },
    {
      id: "location",
      label: "Location",
      placeholder: "Town / village, district",
      help: "Enter the town or village where you plan to work.",
    },
    {
      id: "type",
      label: "Business type",
      placeholder: "Select a type",
      options: [
        "Shop",
        "Food business",
        "Farming / Agriculture",
        "Service business",
        "Manufacturing",
        "Other",
      ],
      help: "Choose the main activity that earns money.",
    },
    {
      id: "investment",
      label: "Approximate investment",
      placeholder: "Select an amount",
      options: [
        "Below ₹50,000",
        "₹50,000 – ₹1 lakh",
        "₹1 lakh – ₹5 lakh",
        "₹5 lakh – ₹10 lakh",
        "Above ₹10 lakh",
      ],
      help: "Estimate your starting costs in rupees.",
    },
    {
      id: "existing",
      label: "Do you already have a business?",
      placeholder: "Select",
      options: [
        "No, I'm starting from scratch",
        "Yes, I already have a small business",
      ],
      full: true,
      help: "Choose whether you already run a business.",
    },
  ],
};

const clean = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[।.!?]+$/u, "")
    .trim();
const amounts = new Set(["loan-amount", "investment", "monthly-income"]);
export function parseAnswer(field, raw, t = (s) => s) {
  if (typeof raw !== "string" || raw.length > 180 || !raw.trim()) return "";
  const text = raw.trim();
  if (!field.options) return text;
  const answer = clean(text);
  const matches = field.options.filter((v) =>
    [v, t(v)].some((label) => clean(label) === answer),
  );
  if (matches.length === 1) return matches[0];
  if (field.id === "existing-loan") {
    if (["হ্যাঁ", "হ্যাঁ‌", "हाँ", "हां"].includes(answer)) return "Yes";
    if (["না", "नहीं"].includes(answer)) return "No";
  }
  if (!amounts.has(field.id)) return "";
  const digits = answer
    .replace(/[०-९০-৯]/gu, (d) =>
      String(d.charCodeAt(0) - (d < "০" ? 2406 : 2534)),
    )
    .replace(
      /^(एक|এক|one|दो|দুই|two|तीन|তিন|three|चार|চার|four|पांच|पाँच|পাঁচ|five)\s/u,
      (_, word) =>
        (["एक", "এক", "one"].includes(word)
          ? 1
          : ["दो", "দুই", "two"].includes(word)
            ? 2
            : ["तीन", "তিন", "three"].includes(word)
              ? 3
              : ["चार", "চার", "four"].includes(word)
                ? 4
                : 5) + " ",
    );
  const m = digits.match(
    /^(?:₹|rs\.?|inr)?\s*((?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?)\s*(lakh[s]?|लाख|लक्ष|লাখ|লক্ষ|thousand|हजार|हज़ार|হাজার)?\s*(?:rupees?|रुपये|रुपए|টাকা|inr)?$/u,
  );
  if (!m) return "";
  const factor = !m[2]
    ? 1
    : /^(thousand|हजार|हज़ार|হাজার)$/.test(m[2])
      ? 1000
      : 100000;
  const amount = Number(m[1].replaceAll(",", "")) * factor;
  const income = field.id === "monthly-income";
  const limits = income
    ? [10000, 25000, 50000]
    : [50000, 100000, 500000, 1000000];
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    limits.includes(amount) ||
    (amount < 1000 && !m[2] && digits === m[1])
  )
    return "";
  return field.options[
    limits.filter((limit) => amount > limit).length + Number(income)
  ];
}

export function applyDraft(formId, state, draft) {
  if (
    !Object.hasOwn(forms, formId) ||
    draft.formId !== formId ||
    state.revision !== draft.revision
  )
    return null;
  const values = { ...state.values };
  let changed = false;
  for (const row of draft.rows) {
    if (!row.confirmed) continue;
    const field = forms[formId].find((f) => f.id === row.id);
    if (
      !field ||
      !["manual", "assistant"].includes(row.source) ||
      !row.value ||
      (field.options
        ? !field.options.includes(row.value)
        : parseAnswer(field, row.value) !== row.value)
    )
      return null;
    changed ||= values[row.id] !== row.value;
    values[row.id] = row.value;
  }
  return changed
    ? { values, revision: state.revision + 1, undo: state.values }
    : null;
}
