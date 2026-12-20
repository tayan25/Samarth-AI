import { apiUrl } from "@/lib/api";
import { supabase } from "@/lib/supabase";

// Only the canvas export is previewed or submitted. The source file stays local.
export async function previewPhoto(file, lite) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error();
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    const ratio = Math.min(
      1,
      (lite ? 768 : 1280) / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    if (Math.min(canvas.width, canvas.height) < 160) throw Error();
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const preview = canvas.toDataURL("image/jpeg", lite ? 0.72 : 0.84);
    if (
      !preview.startsWith("data:image/jpeg;base64,") ||
      preview.length > 2000023
    )
      throw Error();
    return preview;
  } finally {
    bitmap.close();
  }
}
export async function checkPhoto(
  { photos, consent, crop, symptoms, since },
  signal,
) {
  if (!consent || !photos.length || photos.length > 3 || !navigator.onLine)
    throw Error();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token || signal.aborted) throw Error();
  const response = await fetch(apiUrl + "/plants/check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    cache: "no-store",
    signal,
    body: JSON.stringify({
      jpeg: photos[0].split(",")[1],
      ...(photos.length > 1
        ? { views: photos.slice(1).map((p) => p.split(",")[1]) }
        : {}),
      consent,
      crop,
      symptoms,
      since,
    }),
  });
  if (!response.ok) throw Error();
  return (await response.json()).result;
}
