import { supabase } from "@/lib/supabase";
export async function smsAvailable(signal) {
  const url = new URL("/auth/v1/settings", import.meta.env.VITE_SUPABASE_URL);
  const response = await fetch(url, {
    headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw Error();
  const config = await response.json();
  return config.external?.phone === true && config.phone_autoconfirm !== true;
}
export const sendOtp = (phone) =>
  supabase.auth.signInWithOtp({
    phone,
    options: { channel: "sms", shouldCreateUser: true },
  });
export const verifyOtp = (phone, token) =>
  supabase.auth.verifyOtp({ phone, token, type: "sms" });
export const signOut = () => {
  sessionStorage.removeItem("samarthBusinessContext");
  return supabase.auth.signOut();
};
export const googleLogin = (suffix = "") =>
  supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: location.origin + "/login" + suffix },
  });
