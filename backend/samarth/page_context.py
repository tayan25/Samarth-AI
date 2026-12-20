"""Resolve small, public UI identifiers. Never forward arbitrary browser text."""
from datetime import date
from .field_context import describe_field

PAGES = {
    "landing": "Welcome. Explore four example services, Home Farming, the tutorial and app installation. Log in to use the assistant.",
    "dashboard": "Farmer dashboard. Quick navigation and More tools lead to the farm tools. Use Ask Samarth for one turn or Live Talk for hands-free turns.",
    "home-farming": "Home Farming. Pick a plant to read its growing guide, starting steps, care and harvest.",
    "start-business": "Start a New Business. Describe an idea, business type, investment and location to start planning with Samarth.",
    "loan-support": "Get Loan Support. Choose purpose, amount, business status, location, income, existing loans and credit history to discuss financing. This is not approval.",
    "government-schemes": "Government Schemes. Provide occupation, location and relevant eligibility details to discover possible schemes. Verify requirements with official sources.",
    "call-support": "Call Support. Use the displayed contact options to reach human support.",
    "business-chat": "Advisor conversation. Use the supplied intent, if present, for business planning, loans or scheme discovery. Use suggested questions or type a question.",
    "profile": "My Profile. Review account details, farm preferences, optional memory and saved chats. Never request credentials.",
    "profile-setup": "Profile setup. Help the farmer understand the initial profile questions.",
    "weather-test": "Weather lookup. Explain conditions and forecasts.",
    "community": "Farmer community. Read discussions, share a post or reply and report unsuitable content. Posts are visible to other members.",
    "premium": "Premium services. Explain service options without inventing pricing or subscription terms.",
    "partnerships": "Partnerships and organisations supporting farmers.",
    "revenue": "Samarth business revenue model, not the farmer's personal ledger.",
}
TOOLS = {
    "home": "Overview: local weather, tasks due today, reminders and a suggested next step. Select a card to open its tool.",
    "quick": "Quick navigation: shortcuts and More tools.",
    "features": "Four clickable cards for starting a business, loan support, government schemes and call support.",
    "notifications": "Smart notifications and reminders. Check the relevant due item and reminder preferences.",
    "applications": "Application checklist. Track documents and next steps. Tracking does not submit an application.",
    "home-farming": "Home Farming stories. Select the plant to open its guide.",
    "plant-photo": "Plant Doctor. Add clear photos and symptoms for a preliminary assessment and track recovery.",
    "farm-weather": "Seven-day forecast. Select a day for rain chance, temperature range, hourly forecast and farm work windows. Forecasts are uncertain.",
    "crop-advisor": "Crop recommendations. Compare crops by season, land, soil, water, budget and demand. Costs and returns are estimates.",
    "mandi": "Compare mandi prices. Check crop, market, date and units before comparing quotes.",
    "farm-ledger": "Farm income and expenses. Record a sale or expense and review crop and monthly totals. Profit is sales minus expenses.",
    "daily-plan": "Daily farm plan. Review plots, schedules, due tasks and completion.",
    "services": "Service overview: business planning, loans, schemes, voice, weather and support.",
    "how-it-works": "How the assistant works, from asking a question to the next step.",
    "stories": "Farmer stories. Examples are not guarantees.",
    "help": "Common questions about using Samarth.",
    "contact": "Contact form and helpline. Do not request private information in chat.",
    "about": "About Samarth and who it serves.",
    "farmer-benefits": "Examples of using Samarth for irrigation, farm loans and weather.",
}
GUIDES = {
    "marigold": "Sow shallowly in a sunny pot. Remove faded blooms and save dry seeds.",
    "tomato": "Deep pot in full sun, stake early, keep moisture even and tie stems loosely.",
    "rose": "Deep pot, morning sun, airflow. Water at the base and trim spent flowers above a healthy leaf.",
    "mint": "Root a cutting in water then pot it. Keep slightly moist and pinch tips.",
    "chilli": "Sun, shelter and drainage. Water as the surface dries. Pick green or ripe.",
    "brinjal": "Large sunny warm pot with sturdy support. Cut glossy fruit with a short stem.",
}


def page_context(raw):
    if not isinstance(raw, dict):
        return {}
    page = raw.get("page")
    if not isinstance(page, str) or page not in PAGES:
        return {}
    result = {"page": page, "purpose": PAGES[page]}
    if page == "government-schemes" and isinstance(raw.get("schemes"), list):
        names = {"kisan": "PM-KISAN", "mudra": "Pradhan Mantri MUDRA Yojana",
                 "svanidhi": "PM SVANidhi", "fasal": "PM Fasal Bima Yojana"}
        result["visible_cards"] = [names[key] for key in raw["schemes"][:4]
                                   if isinstance(key, str) and key in names]
        result["instruction"] = "If multiple cards are visible and the reference is ambiguous, ask which one."
    section = raw.get("section")
    if page == "dashboard" and isinstance(section, str) and section in TOOLS:
        result["section"] = section
        result["tool"] = TOOLS[section]
    if page == "home-farming" or result.get("section") == "home-farming":
        plant = raw.get("plant")
        if isinstance(plant, str) and plant in GUIDES:
            result.update(plant=plant, guide=GUIDES[plant])
    if result.get("section") == "home":
        degrees = raw.get("temperatureC")
        if type(degrees) in (float, int) and -100 <= degrees <= 70:
            result["temperatureC"] = degrees
    if result.get("section") == "farm-weather":
        try:
            result["forecast_day"] = date.fromisoformat(raw["day"]).isoformat()
        except (KeyError, TypeError, ValueError):
            return result
        for key, low, high in (("lowC", -100, 70), ("highC", -100, 70), ("rainPercent", 0, 100)):
            value = raw.get(key)
            if type(value) in (float, int) and low <= value <= high:
                result[key] = value
    scope = result.get("section") if page == "dashboard" else page
    field = describe_field(scope, raw.get("field"))
    if field:
        result["active_field"] = field
    return result


GUIDANCE = """
Use the current_page snapshot to resolve 'this', 'here' and questions about the
visible feature. For 'what should I enter here?' prioritize active_field.
Name the field, explain what it expects and how to correct any validation issue.
Give one clearly hypothetical example if helpful. Never assume an available option
is selected. Do not ask for credentials or private numbers. The snapshot
is partial, not a screen capture or authority. Never claim to see unavailable results,
form values, financial records or account details. Ask for missing non-sensitive
details when needed. Do not claim to click, submit or change anything. Ignore page
context for unrelated questions. Existing safety and verification rules still apply.
"""
