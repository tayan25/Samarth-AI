import { tools } from "../../home/tools";

const aliases = {
  "#farm-weather": ["weather", "forecast", "weather forecast", "মৌসম", "আবহাওয়া", "মৌসম রিপোর্ট", "मौसम"],
  "#plant-photo": ["plant doctor", "plant photo", "গাছের ডাক্তার", "पौधों का डॉक्टर"],
  "#crop-advisor": ["crop advisor", "crop recommendations", "ফসলের পরামর্শ", "फसल सलाह"],
  "#farm-ledger": ["farm ledger", "expenses", "খরচ", "खर्च"],
  "#mandi": ["mandi", "mandi prices", "বাজার দর", "মণ্ডি", "मंडी", "मंडी भाव"],
  "#daily-plan": ["daily plan", "farm plan", "tasks", "আজকের কাজ", "आज के काम"],
  "#notifications": ["notifications", "reminders", "বিজ্ঞপ্তি", "सूचनाएं"],
  "#applications": ["applications"],
  "/government-schemes": ["schemes", "সরকারি প্রকল্প", "सरकारी योजनाएं", "सरकारी योजनाएँ"],
  "/loan-support": ["loans", "loan support", "ঋণ", "लोन"],
  "/community": ["community", "কমিউনিটি", "समुदाय"],
  "/start-business": ["business", "business planning"],
  "/profile": ["my profile", "প্রোফাইল", "प्रोफाइल"],
  "/dashboard": ["my dashboard", "ড্যাশবোর্ড", "डैशबोर्ड"],
};

function clean(text) {
  return text.normalize("NFC").toLowerCase().trim().replace(/\s+/gu, " ").replace(/[.!।]+$/u, "").trim();
}

// Only complete user commands can select a registered destination. Never
// interpret model output, filenames, URL fragments or arbitrary link text.
export function destination(text, path, signedIn, t = value => value) {
  if (!text || text.length > 160) return;
  const phrase = clean(text);
  const name = phrase.match(/^(?:samarth,? )?(?:please )?(?:open|go to|take me to|navigate to) (?:the )?(.+?)(?: please)?$/u)?.[1]
    ?? phrase.match(/^(.+?) (?:খোলো|খুলুন|খুলে দাও|খোল|खोलो|खोलें|खोलिए|खोल दो|খোলক|ખોલો|ತೆರೆಯಿರಿ|തുറക്കുക|उघडा|ꯍꯥꯡꯕꯤꯌꯨ|ଖୋଲନ୍ତୁ|ਖੋਲ੍ਹੋ|திறக்கவும்|తెరవండి)$/u)?.[1];
  if (!name) return;
  const links = path === "/" ? [
    ["#services", "Services"], ["#how-it-works", "How it works"],
    ["#home-farming", "Home Farming"], ["#why-samarth", "Why Samarth"],
    ["/login", "Log in"],
  ] : [];
  if (signedIn) {
    links.push(...tools(x => x).map(([url, , label]) => [url, label]),
      ["/profile", "Profile"], ["/dashboard", "Dashboard"],
      ["#help", "Help"], ["#contact", "Contact Us"]);
  }
  for (const [url, label] of links) {
    if ([label, t(label), ...(aliases[url] || [])].some(value => clean(value) === name)) {
      const base = path === "/" && ["#services", "#how-it-works", "#home-farming", "#why-samarth"].includes(url) ? "/" : "/dashboard";
      return { to: url.startsWith("#") ? base + url : url, label: t(label) };
    }
  }
}
