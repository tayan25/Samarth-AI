import { useLayoutEffect, useSyncExternalStore } from "react";

// Never capture keystrokes, text, form contents or browser validation messages.
// Retain only the active control until the user changes task or leaves the page.
const forms = [
  ["loan-support", "#loanForm", "loan-purpose loan-amount business-status business-type location existing-loan monthly-income credit-history"],
  ["start-business", "#startForm", "idea location type investment existing"],
  ["government-schemes", "#schemeForm", "occupation age-group annual-income gender business location"],
  ["crop-advisor", "#crop-advisor form", "location climate soil water season demand acres budget"],
  ["farm-ledger", "#farm-ledger form", "kind crop rupees entry_day note"],
  ["daily-plan", "#daily-plan .plot-form", "label crop custom sown interval remind"],
  ["mandi", "#mandi form", "crop state"],
];
const publicChoices = new Set([
  "loan-support:loan-purpose", "loan-support:business-type", "start-business:type",
  "daily-plan:crop", "daily-plan:interval",
]);
let active;
const listeners = new Set();
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function update(next) {
  active = next;
  listeners.forEach(fn => fn());
}
function identify(target) {
  if (!target.matches('select,input:is([type=text],[type=date],[type=number],[type=checkbox],:not([type]))')) return;
  const rule = forms.find(([, selector]) => target.closest(selector));
  if (!rule) return;
  const [scope,, fields] = rule;
  const key = target.name || target.id;
  if (fields.split(" ").includes(key)) return { target, scope, key };
}

export function useFieldTracking(path, enabled) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === active?.target && !entry.isIntersecting) clear();
      }
    });
    function focus({target}) {
      if (target.closest(".samarth-dock,.voice-tools,.voice-stage,.voice-conversation,.reading-panel,.reading-button")) return;
      observer.disconnect();
      update(identify(target));
      if (active) observer.observe(active.target);
    }
    function invalid({target}) {
      // Browsers emit invalid for every failing control. Use the first failure.
      if (target.form?.querySelector(":invalid") === target) focus({target});
    }
    function clear() {
      observer.disconnect();
      update(undefined);
    }
    document.addEventListener("focusin", focus);
    document.addEventListener("change", focus);
    document.addEventListener("invalid", invalid, true);
    document.addEventListener("reset", clear, true);
    return () => {
      document.removeEventListener("focusin", focus);
      document.removeEventListener("change", focus);
      document.removeEventListener("invalid", invalid, true);
      document.removeEventListener("reset", clear, true);
      clear();
    };
  }, [path, enabled]);
}

export function useFieldLabel() {
  const field = useSyncExternalStore(subscribe, () => active);
  const label = field?.target.labels?.[0];
  // Local UI only. Do not read option text or user-entered values.
  return label && Array.from(label.childNodes)
    .filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join("").trim();
}

export function fieldContext(page) {
  if (!active) return;
  const {target, scope, key} = active;
  if (!target.isConnected || target.disabled || !target.getClientRects().length) return;
  const rect = target.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) return;
  if (page !== scope && page !== "dashboard") return;
  const state = target.validity;
  const issue = ["valueMissing","rangeUnderflow","rangeOverflow","stepMismatch",
    "patternMismatch","badInput","tooLong","typeMismatch"].find(k => state[k]);
  const field = { key, issue };
  if (target.tagName === "SELECT" && publicChoices.has(scope + ":" + key))
    field.choice = target.selectedIndex;
  return {scope, field};
}
