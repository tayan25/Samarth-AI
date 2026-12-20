import { useLanguage } from "@/i18n/Language";
export default function EligibilityChecker({ submit }) {
  const { t } = useLanguage();
  return (
    <section className="find-section">
      <h2>{t("Find Schemes for Me")}</h2>
      <p className="subtitle">
        {t(
          "Answer a few simple questions and Samarth will identify potentially relevant government schemes.",
        )}
      </p>
      <form id="schemeForm" onSubmit={submit}>
        <div className="find-grid">
          <div className="form-row">
            <label htmlFor="occupation"> {t("What do you do?")} </label>
            <select id="occupation" required>
              <option value=""> {t("Select your occupation")} </option>
              <option value="farmer"> {t("Farmer / Agriculture")} </option>
              <option value="vendor"> {t("Street Vendor")} </option>
              <option value="business"> {t("Small Business Owner")} </option>
              <option value="worker"> {t("Self-employed / Worker")} </option>
              <option value="other"> {t("Other")} </option>
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="age-group"> {t("What is your age group?")} </label>
            <select id="age-group" required>
              <option value=""> {t("Select your age group")} </option>
              <option value="18-25"> {t("18–25 years")} </option>
              <option value="26-40"> {t("26–40 years")} </option>
              <option value="41-60"> {t("41–60 years")} </option>
              <option value="60+"> {t("Above 60 years")} </option>
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="annual-income">
              {t("Approximate annual household income")}
            </label>
            <select id="annual-income" required>
              <option value=""> {t("Select income range")} </option>
              <option value="below-1-lakh"> {t("Below ₹1 lakh")} </option>
              <option value="1-3-lakh"> {t("₹1 lakh – ₹3 lakh")} </option>
              <option value="3-5-lakh"> {t("₹3 lakh – ₹5 lakh")} </option>
              <option value="5-10-lakh"> {t("₹5 lakh – ₹10 lakh")} </option>
              <option value="above-10-lakh"> {t("Above ₹10 lakh")} </option>
              <option value="not-sure"> {t("I am not sure")} </option>
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="gender"> {t("What is your gender?")} </label>
            <select id="gender" required>
              <option value=""> {t("Select gender")} </option>
              <option value="male"> {t("Male")} </option>
              <option value="female"> {t("Female")} </option>
              <option value="other"> {t("Other")} </option>
              <option value="prefer-not-to-say">
                {" "}
                {t("Prefer not to say")}{" "}
              </option>
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="business">
              {t("Do you currently have a business?")}
            </label>
            <select id="business" required>
              <option value=""> {t("Select an option")} </option>
              <option value="yes"> {t("Yes")} </option>
              <option value="no"> {t("No")} </option>
            </select>
          </div>
          <div className="form-row full">
            <label htmlFor="location"> {t("Location")} </label>
            <input
              type="text"
              id="location"
              placeholder={t("Town / village, district, state")}
              required
            />
          </div>
        </div>
        <button type="submit" className="primary-btn">
          {t("Find Suitable Schemes →")}
        </button>
      </form>
      <div id="resultBox" className="result-box"></div>
      <p className="note">
        {t(
          "This prototype provides guidance only. Actual eligibility, benefits and application decisions are determined by the relevant government department and scheme rules.",
        )}
      </p>
    </section>
  );
}
