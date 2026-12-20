import { createContext, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { apiUrl } from "@/lib/api";
import { languages, useLanguage } from "@/i18n/Language";
import MainLayout from "@/layouts/MainLayout";
import PageHeader from "@/components/navigation/PageHeader";
import "./team.css";
import { Count, LoadingLine } from "@/components/common/Motion";

const Staff = createContext(false);
export function Activity({ children }) {
  const user = useAuth(),
    { locale } = useLanguage();
  const [staff, setStaff] = useState(null);
  const id = user?.id;
  useEffect(() => {
    if (!id) return;
    let active = true,
      last = "";
    function visit() {
      const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
      if (document.hidden || day === last) return;
      last = day;
      supabase.rpc("team_visit", { lang: locale }).then(({ data, error }) => {
        if (active) setStaff(!error && data === true ? id : null);
      });
    }
    visit();
    document.addEventListener("visibilitychange", visit);
    window.addEventListener("pointerdown", visit);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", visit);
      window.removeEventListener("pointerdown", visit);
    };
  }, [id, locale]);
  return (
    <Staff.Provider value={!!id && id === staff}>{children}</Staff.Provider>
  );
}

export function Rating() {
  const staff = useContext(Staff),
    { locale, t } = useLanguage();
  const [state, set] = useState("");
  async function rate(rating) {
    set("sending");
    const { error } = await supabase.rpc("team_visit", {
      lang: locale,
      rating,
    });
    set(error ? "error" : rating ? "Yes" : "No");
  }
  return (
    <div className="team-rating wrap">
      <strong>{t("Was the answer helpful?")}</strong>
      {["Yes", "No"].map((x) => (
        <button
          key={x}
          disabled={state === "sending"}
          aria-pressed={state === x}
          onClick={() => rate(x === "Yes")}
        >
          {state === x ? "✓ " : ""}
          {t(x)}
        </button>
      ))}
      <span role="status">
        {state === "error" ? t("Please try again.") : ""}
      </span>
      {staff && <Link to="/admin">{t("Team dashboard")} →</Link>}
    </div>
  );
}

export default function Team() {
  const user = useAuth();
  return (
    <MainLayout title="Team dashboard">
      <PageHeader />
      <main className="team wrap">
        <Board key={user.id} />
      </main>
    </MainLayout>
  );
}
function Board() {
  const [days, range] = useState(7),
    [revision, refresh] = useState(0);
  const [result, set] = useState(null);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    async function load() {
      const { error, data } = await supabase.rpc("team_summary", { days });
      if (!active) return;
      if (error || !data?.daily?.length) {
        set(error?.code === "42501" ? "denied" : "error");
        return;
      }
      const healthy = await fetch(apiUrl + "/health", {
        signal: controller.signal,
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((v) => v?.status === "ok")
        .catch(() => false);
      if (active)
        set({ ...data, healthy, at: new Date().toLocaleTimeString() });
    }
    load().catch(() => {
      if (active) set("error");
    });
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [days, revision]);
  function update(n) {
    set(null);
    range(n);
    refresh((r) => r + 1);
  }
  return (
    <>
      <header>
        <div>
          <small>SAMARTH AI · TEAM</small>
          <h1>Operations overview</h1>
        </div>
        {result?.daily && (
          <select
            aria-label="Reporting period"
            value={days}
            onChange={(e) => update(Number(e.target.value))}
          >
            <option value={1}>Today</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        )}
        <button onClick={() => update(days)}>Refresh</button>
      </header>
      {!result ? (
        <p role="status"><LoadingLine>Checking access…</LoadingLine></p>
      ) : result === "denied" ? (
        <p role="alert">Only authorised team members can view this page.</p>
      ) : result === "error" ? (
        <p role="alert">Unable to load the dashboard. Please retry.</p>
      ) : (
        <Report data={result} />
      )}
    </>
  );
}
function Report({ data }) {
  const { registered, daily, usage = [], languages: langs = [] } = data;
  const rows = usage || [],
    locales = langs || [];
  const sum = (list, k) => list.reduce((s, r) => s + r[k], 0);
  const [rates, setRates] = useState({});
  const ai = rows.filter((x) => x.calls);
  const priced =
    ai.length &&
    ai.every((x) => rates[x.feature]?.trim() && Number(rates[x.feature]) >= 0);
  const peak = Math.max(1, ...daily.map((r) => r.active));
  return (
    <>
      <p className="team-health">
        Database connected · API {data.healthy ? "online" : "unreachable"} ·
        Checked {data.at} local time
      </p>
      <div className="team-grid">
        {Object.entries({
          "Registered accounts": registered,
          "Active today": daily[0].active,
          "AI attempts": sum(rows, "calls"),
          "Failed requests": sum(rows, "failures"),
        }).map(([k, v]) => (
          <article key={k}>
            <small>{k}</small>
              <h2><Count value={v} /></h2>
          </article>
        ))}
        <article className="half">
          <h2>Daily activity</h2>
          <p>Distinct signed-in visitors · India time</p>
          {daily.map((r) => (
            <div className="team-bar" key={r.day}>
              <span>{r.day.slice(5)}</span>
              <meter min={0} max={peak} value={r.active} />
              <b>{r.active}</b>
            </div>
          ))}
        </article>
        <article className="half">
          <h2>Language preferences</h2>
          <p>Last language per visitor each day</p>
          {locales.length
            ? locales.map((r) => (
                <div className="team-bar" key={r.locale}>
                  <span>{languages[r.locale]?.name}</span>
                  <meter min={0} max={locales[0].total} value={r.total} />
                  <b>{r.total}</b>
                </div>
              ))
            : "No activity recorded."}
          <hr />
          <h2>Answer feedback</h2>
          <p>Latest rating per visitor each day</p>
          <strong>
            {sum(daily, "positive")} helpful · {sum(daily, "negative")}{" "}
            unhelpful
          </strong>
        </article>
        <article className="full">
          <h2>API usage & estimated cost</h2>
          <p>
            Enter your average cost in rupees per model attempt or voice
            session. Estimates stay in this tab and do not reflect provider
            invoices.
          </p>
          <div className="team-table">
            <table>
              <thead>
                <tr>
                  {[
                    "Feature",
                    "Requests",
                    "Failed",
                    "AI attempts",
                    "₹ per attempt",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.feature}>
                    <td>{r.feature}</td>
                    <td>{r.requests}</td>
                    <td>{r.failures}</td>
                    <td>{r.calls}</td>
                    <td>
                      {r.calls ? (
                        <input
                          aria-label={r.feature + " rate"}
                          type="number"
                          min="0"
                          step="any"
                          placeholder="—"
                          value={rates[r.feature] ?? ""}
                          onChange={(e) =>
                            setRates({ ...rates, [r.feature]: e.target.value })
                          }
                        />
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <strong>
            {!rows.length
              ? "No usage recorded."
              : priced
                ? "Estimated total ₹" +
                  ai
                    .reduce((s, r) => s + r.calls * Number(rates[r.feature]), 0)
                    .toFixed(2)
                : ai.length
                  ? "Rates needed for estimate"
                  : "No model attempts recorded."}
          </strong>
        </article>
      </div>
    </>
  );
}
