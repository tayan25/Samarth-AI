import { farmDay } from "../../daily-plan/plan";

export const categories = {crop:"Crops", preference:"Preference", problem:"Crop problem"};

export function safeNote(text) {
  return !!text.trim() && text.length <= 240 &&
    !/[@₹$]|https?:|(?:\p{N}[\s.-]*){4}|\b(?:otp|pin|password|pan|aadhaar|aadhar|bank|loan|income|salary|debt|account|credit|card|phone|email|diagnosis|medicine|health|hospital|diabetes)\b|पासवर्ड|आधार|बैंक|कर्ज|मोबाइल|ওটিপি|পাসওয়ার্ড|ব্যাংক|আধার|ঋণ/iu.test(text);
}

// Only propose a farmer's own short statement. No answer or attachment text.
export function suggestNote(text, user_id) {
  const note = text.trim().replace(/^(?:please )?remember (?:that )?/i,"").trim();
  if (!safeNote(note) || /[?？\n]|[.!।]\s+\S/u.test(note)) return null;
  let category;
  if (/^I (grow|plant|cultivate|farm)\b|^আমি .*চাষ|^मैं .*उगात/iu.test(note)) category="crop";
  else if (/^I prefer\b|^আমার পছন্দ|^मुझे .*पसंद/iu.test(note)) category="preference";
  else if (/^(my|আমার|मेरे|मेरी) .*(leaves|crop|plants?|পাতা|গাছ|पत्त|पौध)/iu.test(note)) category="problem";
  else return null;
  return {user_id, note, category, source_day:farmDay(), expires_on:null};
}
