import { createContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { discardPilot } from "@/features/pilot/session";
export const AuthContext = createContext(undefined);
export function AuthProvider({ children }) {
  // undefined means the persisted session or OAuth callback is still being read.
  const [user, setUser] = useState(undefined);
  const [sessionVersion, resetViews] = useState(0);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        navigator.serviceWorker?.getRegistration().then(async reg=>{
          const sub=await reg?.pushManager?.getSubscription();
          await sub?.unsubscribe();
        }).catch(()=>{});
        discardPilot();
        // Clear drafts and voice state on public pages, including other tabs.
        resetViews((version) => version + 1);
        sessionStorage.removeItem("samarthBusinessContext");
      }
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) return;
    // A frozen history entry may have missed sign-out in another tab.
    function hide(event) {
      if (event.persisted) document.documentElement.style.visibility = "hidden";
    }
    function restore(event) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
      document.documentElement.style.removeProperty("visibility");
    };
  }, [user]);
  return (
    <AuthContext.Provider key={sessionVersion} value={user}>
      {children}
    </AuthContext.Provider>
  );
}
