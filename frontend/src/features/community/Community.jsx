import { useEffect, useState } from "react";
import MainLayout from "@/layouts/MainLayout";
import PageHeader from "@/components/navigation/PageHeader";
import { languages, useLanguage } from "@/i18n/Language";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/features/auth/hooks/useAuth";
import "./community.css";
import { LoadingLine } from "@/components/common/Motion";

const topics = {
  question: "Question",
  discussion: "Discussion",
  story: "Success story",
};
const empty = { area: "", topic: "", language_code: "" };
function Fields({ filter = false }) {
  const { t, locale } = useLanguage();
  return (
    <>
      <label>
        {t(filter ? "Search region" : "District or state")}
        <input
          required={!filter}
          name="area"
          maxLength={80}
          placeholder={filter ? t("All regions") : undefined}
          pattern={filter ? undefined : ".*\\S.*"}
        />
      </label>
      <label>
        {t("Topic")}
        <select name="topic">
          {filter && <option value="">{t("All topics")}</option>}
          {Object.entries(topics).map(([id, text]) => (
            <option key={id} value={id}>
              {t(text)}
            </option>
          ))}
        </select>
      </label>
      <Language filter={filter} initial={filter ? "" : locale} />
    </>
  );
}
function Language({ filter, initial }) {
  const { t } = useLanguage();
  return (
    <label>
      {t("Post language")}
      <select name="language_code" defaultValue={initial}>
        {filter && <option value="">{t("All languages")}</option>}
        {Object.entries(languages).map(([id, l]) => (
          <option key={id} value={id}>
            {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}
function Compose({ parent, onPublished }) {
  const { t, locale } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    if (!fields.content.trim()) {
      setError(true);
      return;
    }
    setBusy(true);
    setError(false);
    try {
      const { error, data } = await supabase.rpc("community_publish", {
        ...fields,
        thread_id: parent || null,
      });
      if (error || !data) throw Error();
      form.reset();
      onPublished();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        {parent ? <Language initial={locale} /> : <Fields />}
        <label className="wide">
          {t(parent ? "Write a reply" : "Write your post")}
          <textarea
            required
            name="content"
            maxLength={1500}
            rows={parent ? 3 : 5}
            dir="auto"
          />
        </label>
        <p className="wide">
          {t(
            "Visible to all signed-in members. Leave out phone numbers, addresses and private details.",
          )}
        </p>
        <button>{t(parent ? "Publish reply" : "Publish post")}</button>
        {error && (
          <p role="alert">
            {t("Unable to publish. Check the details and try again shortly.")}
          </p>
        )}
      </fieldset>
    </form>
  );
}
function Post({ row, parent, refresh }) {
  const { t, locale } = useLanguage();
  const [open, expand] = useState(false);
  const [total, count] = useState(row.replies);
  const [reported, report] = useState(row.reported);
  const [status, set] = useState("");
  async function act() {
    const op = row.mine ? "delete" : "report";
    if (
      !window.confirm(
        t(
          row.mine
            ? parent
              ? "Delete this reply?"
              : "Delete this post and all its replies?"
            : "Report this message to the team?",
        ),
      )
    )
      return;
    set("busy");
    try {
      const res = await supabase.rpc("community_action", {
        target: row.id,
        operation: op,
      });
      if (res.error || !res.data) throw Error();
      if (row.mine) refresh();
      else report(true);
      set("");
    } catch {
      set("error");
    }
  }
  return (
    <article className={parent ? "community-reply" : "community-post"}>
      <header>
        <strong>
          {row.expert_name || t("Farmer") + " · " + row.alias_code}
          {row.mine ? " (" + t("You") + ")" : ""}
        </strong>
        {row.expert_name && (
          <span className="expert">
            ✓ {t("Verified agricultural expert")} · {row.specialty}
          </span>
        )}
        <time dateTime={row.created_at}>
          {new Date(row.created_at).toLocaleString(locale + "-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </time>
      </header>
      <div className="post-meta">
        {!parent && t(topics[row.category]) + " · " + row.region + " · "}
        {languages[row.lang].name}
      </div>
      <p dir="auto" lang={row.lang} className="post-content">
        {row.body}
      </p>
      <div className="community-actions">
        {!parent && (
          <button aria-expanded={open} onClick={() => expand(!open)}>
            {t(open ? "Close replies" : "Replies")} ({total})
          </button>
        )}
        <button
          className="subtle"
          disabled={reported || status === "busy"}
          onClick={act}
        >
          {t(
            row.mine
              ? parent
                ? "Delete reply"
                : "Delete post"
              : reported
                ? "Reported"
                : "Report post",
          )}
        </button>
        {status === "error" && <p role="alert">{t("Please try again.")}</p>}
      </div>
      {open && (
        <Feed
          parent={row.id}
          adjust={(n) => count((old) => Math.max(0, Number(old) + n))}
        />
      )}
    </article>
  );
}
function Feed({ parent = null, adjust }) {
  const { t } = useLanguage();
  const [query, change] = useState({ ...empty, page_no: 0 });
  const [rows, show] = useState(null);
  const [failed, fail] = useState(false);
  const [writing, write] = useState(false);
  const [filters, reset] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      show(null);
      fail(false);
      try {
        const { data, error } = await supabase.rpc("community_feed", {
          ...query,
          thread_id: parent,
        });
        if (error || !Array.isArray(data)) throw Error();
        if (active) show(data);
      } catch {
        if (active) fail(true);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [query, parent]);
  function clear() {
    reset((n) => n + 1);
    change({ ...empty, page_no: 0 });
  }
  function published() {
    if (parent) adjust(1);
    write(false);
    clear();
  }
  function removed() {
    if (parent) adjust(-1);
    change({
      ...query,
      page_no:
        rows.length === 1 ? Math.max(0, query.page_no - 1) : query.page_no,
    });
  }
  return (
    <div className={parent ? "community-thread" : "community-feed"}>
      {!parent && (
        <>
          <button
            className="start-post"
            aria-expanded={writing}
            onClick={() => write(!writing)}
          >
            {writing ? t("Cancel") : "+ " + t("New post")}
          </button>
          {writing && <Compose onPublished={published} />}
          <form
            className="community-search"
            key={filters}
            onSubmit={(e) => {
              e.preventDefault();
              change({
                ...Object.fromEntries(new FormData(e.currentTarget)),
                page_no: 0,
              });
            }}
          >
            <fieldset>
              <Fields filter />
              <button>{t("Filter posts")}</button>
              <button type="button" className="subtle" onClick={clear}>
                {t("Clear filters")}
              </button>
            </fieldset>
          </form>
        </>
      )}
      {failed ? (
        <p role="alert">{t("Please try again.")}</p>
      ) : !rows ? (
        <p role="status"><LoadingLine>{t("Loading...")}</LoadingLine></p>
      ) : !rows.length && !parent ? (
        <p role="status">
          {t("No posts found. Try different filters or start a discussion.")}
        </p>
      ) : (
        rows
          .slice(0, 10)
          .map((row) => (
            <Post key={row.id} row={row} parent={parent} refresh={removed} />
          ))
      )}
      <div className="community-actions">
        {query.page_no > 0 && (
          <button
            onClick={() => change({ ...query, page_no: query.page_no - 1 })}
          >
            {t("Previous")}
          </button>
        )}
        <button className="subtle" onClick={() => change({ ...query })}>
          {t("Refresh posts")}
        </button>
        {rows?.length > 10 && (
          <button
            onClick={() => change({ ...query, page_no: query.page_no + 1 })}
          >
            {t("Next")}
          </button>
        )}
      </div>
      {parent && <Compose parent={parent} onPublished={published} />}
    </div>
  );
}
export default function Community() {
  const { t } = useLanguage();
  const user = useAuth();
  return (
    <MainLayout title="Farmer community">
      <PageHeader />
      <main className="community wrap">
        <div className="community-intro">
          <h1>{t("Farmer community")}</h1>
          <p>
            {t("Ask a question, share a success story or help another farmer.")}
          </p>
          <small>
            {t(
              "Community messages are personal experiences. Verify advice with a local expert.",
            )}
          </small>
        </div>
        <Feed key={user.id} />
      </main>
    </MainLayout>
  );
}
