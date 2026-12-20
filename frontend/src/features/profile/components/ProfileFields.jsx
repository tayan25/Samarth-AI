import { useLanguage } from "@/i18n/Language";
const fields = [
  ["fullName", "Full Name"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["village", "Village / Town"],
  ["district", "District"],
  ["state", "State"],
  ["occupation", "Occupation"],
  ["businessStatus", "Business Status"],
  ["businessType", "Business Type"],
];
export default function ProfileFields({ values }) {
  const { t } = useLanguage();
  return (
    <div className="profile-grid">
      {fields.map(([id, label]) => (
        <div
          className={id === "email" ? "profile-field full" : "profile-field"}
          key={id}
        >
          <span className="profile-field-label">{t(label)}</span>
          <span className="profile-field-value" id={id}>
            {!values[id]
              ? t("Not provided")
              : [
                    "occupation",
                    "businessType",
                    "businessStatus",
                    "state",
                  ].includes(id)
                ? t(values[id])
                : values[id]}
          </span>
        </div>
      ))}
    </div>
  );
}
