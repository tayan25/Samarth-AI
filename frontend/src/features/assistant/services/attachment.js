import { apiUrl } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { previewPhoto } from "@/features/plant-photo/photo";
import { personalContext } from "@/features/profile/services/personal";

export async function prepareFile(file, lite) {
  if (!file.size) throw Error();
  if (file.type === "application/pdf") {
    if (file.size > 4 * 1024 * 1024 || !(await file.slice(0, 5).text()).startsWith("%PDF-"))
      throw Error();
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    return { mime: file.type, data };
  }
  const preview = await previewPhoto(file, lite);
  return { mime: "image/jpeg", data: preview.split(",")[1] };
}

export async function analyzeFile(payload, signal) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token || signal.aborted) throw Error();
  const personal = await personalContext(session.user?.id).catch(() => undefined);
  const response = await fetch(apiUrl + "/chat/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]),
    cache: "no-store",
    body: JSON.stringify({...payload, personal}),
  });
  if (!response.ok) throw Error();
  const { answer } = await response.json();
  if (typeof answer !== "string" || !answer.trim()) throw Error();
  return answer;
}
