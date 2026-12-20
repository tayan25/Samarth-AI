import { useState, useRef, useEffect } from "react";
import { useLanguage } from "@/i18n/Language";
import { usePreferences } from "@/access/Preferences";
import { previewPhoto, checkPhoto } from "./photo";
import "./plant-photo.css";
import { Journal, Care, Experts } from "./Recovery.jsx";

export default function PlantPhoto({ crop = "" }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  return (
    <section id="plant-photo" className="plant-check">
      <svg
        width="34"
        height="34"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      >
        <path d="M3 7h4l2-3h6l2 3h4v13H3Z" />
        <circle cx="12" cy="13" r="4" />
      </svg>
      <h2>{t("Plant doctor")}</h2>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {t("Choose photo")} ↗
      </button>
      {open && <PhotoDialog initial={crop} dismiss={() => setOpen(false)} />}
    </section>
  );
}

function PhotoDialog({ initial, dismiss }) {
  const { t } = useLanguage();
  const { lite } = usePreferences();
  const dialog = useRef(null);
  const controller = useRef(null);
  const version = useRef(0);
  const [crop, setCrop] = useState(initial);
  const [symptoms, setSymptoms] = useState("");
  const [since, setSince] = useState("");
  const [photos, setPhotos] = useState([]);
  const photo = photos.length > 0;
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState("");
  const [result, setResult] = useState("");
  const results = {
    unclear: t("Take a clearer close-up in daylight."),
    healthy: t("No obvious damage is visible. Keep watching for changes."),
    uncertain: t("The cause is unclear. Ask a local agricultural expert."),
    pests: t("Possible pest damage. Check under the leaves."),
    water: t("Possible water stress. Check soil moisture."),
    spots: t("Leaf spots are visible. Check nearby leaves."),
    nutrients: t("Possible nutrient stress. Ask about a soil test."),
  };
  useEffect(() => {
    dialog.current.showModal();
    return () => {
      version.current = 0;
      controller.current?.abort();
    };
  }, []);
  function reset() {
    setConsent(false);
    setResult("");
    setState("");
  }
  async function choose(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    e.target.value = "";
    const id = ++version.current;
    reset();
    if (files.length + photos.length > 3) {
      setState("limit");
      return;
    }
    setState("reading");
    try {
      const next = [...photos];
      for (const file of files) next.push(await previewPhoto(file, lite));
      if (version.current === id) {
        if (new Set(next).size !== next.length) {
          setState("limit");
          return;
        }
        setPhotos(next);
        setState("");
      }
    } catch {
      if (version.current === id) setState("invalid");
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (
      !photo ||
      !consent ||
      controller.current ||
      !crop.trim() ||
      !symptoms.trim() ||
      !since.trim()
    )
      return;
    const request = new AbortController();
    controller.current = request;
    const timeout = setTimeout(() => request.abort(), 35000);
    setState("sending");
    setResult("");
    try {
      const value = await checkPhoto(
        { photos, consent, crop, symptoms, since },
        request.signal,
      );
      if (!Object.hasOwn(results, value)) throw Error();
      setResult(value);
      setState("");
    } catch {
      setState(navigator.onLine ? "error" : "offline");
    } finally {
      clearTimeout(timeout);
      controller.current = null;
      setConsent(false);
    }
  }
  const busy = state === "sending" || state === "reading";
  useEffect(() => {
    if (result || state) dialog.current.scrollTop = 0;
  }, [result, state]);
  return (
    <dialog
      ref={dialog}
      className="plant-dialog"
      aria-labelledby="photo-title"
      onClose={dismiss}
    >
      <div className="doctor-body">
        <div className="plant-bar">
          <h2 id="photo-title">{t("Plant doctor")}</h2>
          <button type="button" onClick={() => dialog.current.close()}>
            {t(result ? "Done" : "Cancel")}
          </button>
        </div>
        <div role="status" className="plant-response">
          {["reading", "sending"].includes(state) && t("Loading...")}
          {state === "invalid" &&
            t("Use a clear JPG, PNG or WebP photo up to 12 MB.")}
          {state === "error" && t("Please try again.")}
          {state === "limit" && t("Choose up to three different photos.")}
          {state === "offline" && t("Offline")}
          {result && (
            <>
              <strong>{results[result]}</strong>
              <Care finding={result} />
              {result !== "uncertain" && (
                <p>
                  {t(
                    "If symptoms persist or spread, ask a local agricultural expert.",
                  )}
                </p>
              )}
            </>
          )}
        </div>
        <Journal
          key={result}
          results={results}
          finding={result}
          crop={crop.trim()}
          symptoms={symptoms.trim()}
        />
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <p>
              {t(
                "Add up to three different views of the same plant. Try the whole plant, the affected area and the underside of a leaf.",
              )}
            </p>
            <div className="plant-views">
              {photos.map((src, index) => (
                <div key={index}>
                  <img
                    src={src}
                    alt={t("Plant photo check") + " " + (index + 1)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      reset();
                      setPhotos(photos.filter((_, i) => i !== index));
                    }}
                  >
                    {t("Remove photo")} {index + 1}
                  </button>
                </div>
              ))}
            </div>
            {photos.length < 3 && (
              <label className="plant-file">
                {t(photo ? "Add another view" : "Choose photo")}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={choose}
                />
              </label>
            )}
            {!photo && !state && (
              <p>{t("Use a clear JPG, PNG or WebP photo up to 12 MB.")}</p>
            )}
            {photo && (
              <>
                <label>
                  {t("Crop")}
                  <input
                    required
                    maxLength={80}
                    value={crop}
                    onChange={(e) => {
                      setCrop(e.target.value);
                      reset();
                    }}
                  />
                </label>
                <label>
                  {t("What do you notice?")}
                  <textarea
                    rows={2}
                    required
                    maxLength={400}
                    value={symptoms}
                    onChange={(e) => {
                      setSymptoms(e.target.value);
                      reset();
                    }}
                  />
                </label>
                <label>
                  {t("Since when?")}
                  <input
                    required
                    maxLength={80}
                    value={since}
                    onChange={(e) => {
                      setSince(e.target.value);
                      reset();
                    }}
                  />
                </label>
                <label className="plant-consent">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  {t(
                    photos.length > 1
                      ? "I agree to send these photos and details to Google Gemini. Samarth does not save photos."
                      : "I agree to send this photo and these details to Google Gemini. Samarth does not save the photo.",
                  )}
                </label>
                <button
                  className="plant-send"
                  disabled={
                    !consent ||
                    !crop.trim() ||
                    !symptoms.trim() ||
                    !since.trim()
                  }
                >
                  {t("Check photo")}
                </button>
              </>
            )}
          </fieldset>
        </form>
        <Experts />
      </div>
    </dialog>
  );
}
