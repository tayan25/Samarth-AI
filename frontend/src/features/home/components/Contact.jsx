import { useLanguage } from "@/i18n/Language";
export default function Contact() {
  const { t, locale } = useLanguage();
  const number = import.meta.env.VITE_WHATSAPP_NUMBER;
  return (
    <section className="contact" id="contact">
      <div className="wrap contact-inner">
        <div className="contact-copy">
          <p className="eyebrow">{t("Contact Us")}</p>
          <h2 className="section-title">{t("We're a call away")}</h2>
          <p className="section-sub">
            {t(
              "Reach the Samarth AI team directly, or just call the helpline and speak to Samarth itself.",
            )}
          </p>
          <ul className="contact-list">
            {/^[1-9][0-9]{6,14}$/.test(number || "") && (
              <li>
                <a className="btn btn-primary" href={`https://wa.me/${number}?text=HELP%20${locale}`}
                   target="_blank" rel="noopener noreferrer">
                  {t("Ask Samarth")} · WhatsApp ↗
                </a>
              </li>
            )}
            <li>
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 5c0 8.3 6.7 15 15 15h1a2 2 0 0 0 2-2v-2.2a1 1 0 0 0-.8-1L17 13.5a1 1 0 0 0-1.1.4l-1 1.4a12 12 0 0 1-5.2-5.2l1.4-1a1 1 0 0 0 .4-1.1L9.2 3.8a1 1 0 0 0-1-.8H6a2 2 0 0 0-2 2Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
              <div>
                <strong>{t("Helpline")}</strong>
                <span>033 4805 4060</span>
              </div>
            </li>
            <li>
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 6h16v12H4z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="m4 7 8 6 8-6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
              <div>
                <strong>{t("Email")}</strong>
                <span>aisamarthofficial@gmail.com</span>
              </div>
            </li>
            <li>
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.7 12 21 12 21Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle
                  cx="12"
                  cy="9.5"
                  r="2.3"
                  stroke="currentColor"
                  strokeWidth="1.5"
                ></circle>
              </svg>
              <div>
                <strong>{t("Office")}</strong>
                <span> {t("New Garia , Kolkata, West Bengal")}</span>
              </div>
            </li>
          </ul>
        </div>
        <form
          className="contact-form"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="form-row">
            <label>
              {t("Your name")}{" "}
              <input
                type="text"
                name="name"
                placeholder={t("Full name")}
                required
              />
            </label>
            <label>
              {t("Phone number")}{" "}
              <input
                type="tel"
                name="phone"
                placeholder={t("10-digit mobile number")}
                required
              />
            </label>
          </div>
          <label>
            {t("Village / Town")}{" "}
            <input
              type="text"
              name="village"
              placeholder={t("Where are you calling from?")}
            />
          </label>
          <label>
            {t("How can we help?")}{" "}
            <textarea
              name="message"
              rows="4"
              placeholder={t(
                "Tell us what you need — a scheme, a loan, or something else",
              )}
            ></textarea>
          </label>
          <button type="submit" className="submit-btn">
            {t("Send message")}
          </button>
        </form>
      </div>
    </section>
  );
}
