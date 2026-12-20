import { useLanguage } from "@/i18n/Language";
import itc from "@/assets/partners/itc.png";
import dehaat from "@/assets/partners/dehaat.png";
import nabard from "@/assets/partners/nabard.png";
import hdfc from "@/assets/partners/hdfc.png";
import icici from "@/assets/partners/icici.png";
import pnb from "@/assets/partners/pnb.png";

export default function PartnerGrid() {
  const { t } = useLanguage();
  return (
    <section className="partnership-grid">
      <article className="partnership-card">
        <div className="partnership-card-top">
          <div className="partnership-icon"> 🌾 </div>
          <div>
            <h2>{t("Agricultural")}</h2>
            <p className="partnership-card-subtitle">
              {t("Farm services & market access")}
            </p>
          </div>
        </div>
        <ul className="partner-list">
          <li>
            <span className="partner-dot"></span>
            <img loading="lazy" decoding="async"
              src={itc}
              alt={t("ITC Agri Business")}
              className="partner-logo"
            />
          </li>
          <li>
            <span className="partner-dot"></span>
            <img loading="lazy" decoding="async" src={dehaat} alt={t("DeHaat")} className="partner-logo" />
          </li>
        </ul>
        <div className="partnership-value">
          <strong>{t("Potential value")}</strong>{" "}
          {t(
            "Agricultural services, market access, procurement, inputs and farmer-service referrals.",
          )}
        </div>
      </article>
      <article className="partnership-card">
        <div className="partnership-card-top">
          <div className="partnership-icon"> 🏦 </div>
          <div>
            <h2>{t("Financial")}</h2>
            <p className="partnership-card-subtitle">
              {t("Finance & financial services")}
            </p>
          </div>
        </div>
        <ul className="partner-list">
          <li>
            <span className="partner-dot"></span>
            <img loading="lazy" decoding="async" src={nabard} alt={t("NABARD")} className="partner-logo" />
          </li>
          <li>
            <span className="partner-dot"></span>
            <img loading="lazy" decoding="async" src={hdfc} alt={t("HDFC Bank")} className="partner-logo" />
          </li>
          <li>
            <span className="partner-dot"></span>
            <img loading="lazy" decoding="async" src={icici} alt={t("ICICI Bank")} className="partner-logo" />
          </li>
          <li>
            <span className="partner-dot"></span>
            <img loading="lazy" decoding="async"
              src={pnb}
              alt={t("Punjab National Bank")}
              className="partner-logo"
            />
          </li>
        </ul>
        <div className="partnership-value">
          <strong>{t("Potential value")}</strong>{" "}
          {t(
            "Financial literacy, suitable financial products, loan discovery and eligible-user referrals.",
          )}
        </div>
      </article>
      <article className="partnership-card">
        <div className="partnership-card-top">
          <div className="partnership-icon"> 🏛️ </div>
          <div>
            <h2>{t("Government")}</h2>
            <p className="partnership-card-subtitle">
              {t("Public programs & digital governance")}
            </p>
          </div>
        </div>
        <ul className="partner-list">
          <li>
            <span className="partner-dot"></span>
            <span>{t("State Agriculture Departments")}</span>
          </li>
          <li>
            <span className="partner-dot"></span>
            <span>{t("Digital Governance Programs")}</span>
          </li>
        </ul>
        <div className="partnership-value">
          <strong>{t("Potential value")}</strong>{" "}
          {t(
            "Institutional deployment, implementation, support contracts and access to verified public information.",
          )}
        </div>
      </article>
      <article className="partnership-card">
        <div className="partnership-card-top">
          <div className="partnership-icon"> 📱 </div>
          <div>
            <h2>{t("Micro-Influencers")}</h2>
            <p className="partnership-card-subtitle">
              {t("Awareness & rural outreach")}
            </p>
          </div>
        </div>
        <ul className="partner-list">
          <li>
            <span className="partner-dot"></span>
            <span>{t("Short educational videos")}</span>
          </li>
          <li>
            <span className="partner-dot"></span>
            <span>{t("Local-language tutorials")}</span>
          </li>
          <li>
            <span className="partner-dot"></span>
            <span>{t("Future awareness campaigns")}</span>
          </li>
        </ul>
        <div className="partnership-value">
          <strong>{t("Potential value")}</strong>{" "}
          {t(
            "User acquisition, awareness and future sponsored educational campaigns.",
          )}
        </div>
      </article>
    </section>
  );
}
