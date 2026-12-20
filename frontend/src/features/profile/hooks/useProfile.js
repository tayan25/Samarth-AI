import { useLanguage } from "@/i18n/Language";
import { useState, useEffect } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getProfile } from "../services/profileService";
export function useProfile() {
  const { t } = useLanguage();
  const user = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    getProfile(user.id)
      .then((data) => {
        if (!current) return;
        if (!data)
          setError(
            "No profile information was found. Please complete your profile setup.",
          );
        else setProfile(data);
      })
      .catch(() => {
        if (current) setError("Unable to load your profile. Please try again.");
      });
    return () => {
      current = false;
    };
  }, [user.id]);
  const name =
    profile &&
    (profile.full_name || user.user_metadata?.full_name || t("Samarth User"));
  const email =
    profile && (profile.email || user.email || t("Email not available"));
  return {
    profile,
    error,
    name,
    email,
    values: {
      ...profile,
      fullName: profile?.full_name,
      phone: profile?.phone || user.phone,
      email: profile?.email || user.email,
      businessStatus: profile?.business_status,
      businessType: profile?.business_type,
    },
  };
}
