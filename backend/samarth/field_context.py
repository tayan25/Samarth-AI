"""Known field descriptions for on-demand help. No form values are accepted."""

BUSINESS_TYPES = ("Shop", "Food business", "Farming / Agriculture", "Service business", "Manufacturing", "Other")
AMOUNTS = ("Below ₹50,000", "₹50,000 – ₹1 lakh", "₹1 lakh – ₹5 lakh",
           "₹5 lakh – ₹10 lakh", "Above ₹10 lakh")
YES_NO = ("Yes", "No")
LOCATION = ("Location: town or village, district and state. No precise address.", ())
FIELDS = {
    "loan-support": {
        "loan-purpose": ("Purpose of the loan", ("Starting a new business", "Expanding an existing business",
                         "Buying equipment", "Working capital", "Agriculture / Farming", "Other")),
        "loan-amount": ("Approximate amount to borrow in rupees, not total project cost", AMOUNTS),
        "business-status": ("Current business status", ("Planning to start", "Already running a business")),
        "business-type": ("Main business activity", BUSINESS_TYPES),
        "location": LOCATION,
        "existing-loan": ("Whether the applicant already has outstanding loans", YES_NO),
        "monthly-income": ("Approximate income for one month, not annual income",
                           ("No regular income yet", "Below ₹10,000", "₹10,000 – ₹25,000",
                            "₹25,000 – ₹50,000", "Above ₹50,000")),
        "credit-history": ("Whether the applicant knows their credit score. No actual score needed",
                           ("Yes, I know my score", "No, I don't know", "I don't have a credit history")),
    },
    "start-business": {
        "idea": ("What the applicant plans to sell or provide, e.g. milk collection", ()),
        "location": ("Town or village and district. No precise address.", ()),
        "type": ("Main type of business", BUSINESS_TYPES),
        "investment": ("Approximate initial investment in rupees", AMOUNTS),
        "existing": ("Starting from scratch or already running a small business", YES_NO),
    },
    "government-schemes": {
        "occupation": ("Main occupation", ("Farmer", "Street vendor", "Small business owner", "Self-employed or worker", "Other")),
        "age-group": ("Current age range in years", ("18–25", "26–40", "41–60", "Above 60")),
        "annual-income": ("Approximate income for one year, not monthly income",
                          ("Below ₹1 lakh", "₹1–3 lakh", "₹3–5 lakh", "₹5–10 lakh", "Above ₹10 lakh", "Not sure")),
        "gender": ("Gender", ("Male", "Female", "Other", "Prefer not to say")),
        "business": ("Currently has a business", YES_NO),
        "location": LOCATION,
    },
    "crop-advisor": {
        "location": ("District and state", ()),
        "climate": ("Typical local climate, such as hot and humid", ()),
        "soil": ("Soil type, such as clay, sandy or loam", ()),
        "water": ("How reliably water is available for irrigation", ()),
        "season": ("Intended growing season", ()),
        "demand": ("Local buyer demand, or unknown if unsure", ()),
        "acres": ("Plot area in acres, 0.01 to 10000 in steps of 0.01", ()),
        "budget": ("Total budget in whole rupees from 1 to 1000000000", ()),
    },
    "daily-plan": {
        "label": ("Short planting label to distinguish plots, up to 60 characters", ()),
        "crop": ("Crop to track", ("Marigold", "Tomato", "Rose", "Mint", "Chilli", "Brinjal", "Other crop")),
        "custom": ("Name of another crop, up to 60 characters", ()),
        "sown": ("Optional planting date between 1900 and 2100", ()),
        "interval": ("How often to check the crop, not a fixed watering schedule",
                     ("Every day", "Every 2 days", "Every 3 days", "Every week")),
        "remind": ("Optional dashboard reminders for care checks", ()),
    },
    "farm-ledger": {
        "kind": ("Transaction type", ("Expense", "Harvest sale")),
        "crop": ("Crop name for grouping expenses and sales", ()),
        "rupees": ("Transaction amount in rupees", ()),
        "entry_day": ("Date of transaction, no later than today", ()),
        "note": ("Optional short note, up to 140 characters. Avoid private information.", ()),
    },
    "mandi": {
        "crop": ("Crop in English, starting with a letter, e.g. Rice", ()),
        "state": ("Indian state in English, starting with a letter, e.g. West Bengal", ()),
    },
}
# Public options only. All other selections, especially finances, stay private.
CHOICES = {("loan-support", "loan-purpose"): 1, ("loan-support", "business-type"): 1,
           ("start-business", "type"): 1, ("daily-plan", "crop"): 0, ("daily-plan", "interval"): 0}
ISSUES = {"valueMissing": "required and empty", "rangeUnderflow": "below minimum",
          "rangeOverflow": "above maximum", "stepMismatch": "incorrect increment",
          "patternMismatch": "wrong format", "badInput": "invalid input",
          "tooLong": "too long", "typeMismatch": "incorrect type"}


def describe_field(scope, raw):
    if not isinstance(raw, dict):
        return None
    key = raw.get("key")
    fields = FIELDS.get(scope, {})
    if not isinstance(key, str) or key not in fields:
        return None
    description, options = fields[key]
    result = {"field": description}
    if options:
        result["available_options"] = options
    issue = raw.get("issue")
    if isinstance(issue, str) and issue in ISSUES:
        result["validation"] = ISSUES[issue]
    offset = CHOICES.get((scope, key))
    choice = raw.get("choice")
    if offset is not None and type(choice) is int and offset <= choice < len(options) + offset:
        result["selected"] = options[choice - offset]
    return result
