import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { saveProfile } from "../services/profileService";
export function useProfileSetup() {
  const user = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const destination = ["home-farming", "business-chat"].includes(next)
    ? "/" + next
    : "/dashboard";
  const timer = useRef();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const back = () =>
    navigate(destination === "/dashboard" ? "/login" : "/login?next=" + next);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function save(event) {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    const fullName = fields.fullName.value.trim();
    if (!fullName)
      return setMessage({
        type: "error",
        text: "Please enter your full name.",
      });
    setBusy(true);
    setMessage({ type: "", text: "" });
    try {
      const saved = await saveProfile({
        full_name: fullName,
        village: fields.village.value.trim() || null,
        district: fields.district.value.trim() || null,
        state: fields.state.value || null,
        occupation: fields.occupation.value || null,
        business_status: fields.businessStatus.value || null,
        business_type: fields.businessType.value || null,
      });
      if (!saved) {
        setMessage({
          type: "error",
          text: "Your session has expired. Please login again.",
        });
        timer.current = setTimeout(back, 1500);
        return;
      }
      setMessage({ type: "success", text: "Profile saved successfully!" });
      timer.current = setTimeout(() => navigate(destination), 1200);
    } catch {
      setMessage({
        type: "error",
        text: "Unable to save your profile. Please try again.",
      });
      setBusy(false);
    }
  }
  const label =
    message.type === "success" ? "Saved ✓" : busy ? "Saving..." : "Continue →";
  return { user, save, back, busy, label, message };
}
