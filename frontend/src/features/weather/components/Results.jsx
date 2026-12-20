import { useLanguage } from "@/i18n/Language";
import { Fragment } from "react";
export default function Results({ entries = [] }) {
  const { t } = useLanguage();
  return entries.map(({ text, type, data }, i) => (
    <Fragment key={i}>
      <p className={type}>
        {text
          .split(/(?<=: )/)
          .map(t)
          .join("")}
      </p>
      {data && (
        <pre>
          {typeof data === "string"
            ? data.replace(/Latitude:|Longitude:/g, (label) => t(label))
            : JSON.stringify(data, null, 2)}
        </pre>
      )}
    </Fragment>
  ));
}
