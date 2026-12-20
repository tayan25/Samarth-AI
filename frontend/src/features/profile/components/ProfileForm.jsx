import { useLanguage } from "@/i18n/Language";
export default function ProfileForm({ user, save, busy, label, message }) {
  const { t } = useLanguage();
  return (
    <form className="profile-form" id="profileForm" onSubmit={save}>
      <div className="form-group">
        <label className="form-label" htmlFor="fullName">
          {t("Full name")} <span className="required">*</span>
        </label>
        <input
          type="text"
          id="fullName"
          className="form-input"
          placeholder={t("Enter your full name")}
          autoComplete="name"
          required
          defaultValue={user.user_metadata?.full_name || ""}
        />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="village">
            {t("Village / Town")}
          </label>
          <input
            type="text"
            id="village"
            className="form-input"
            placeholder={t("Enter village or town")}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="district">
            {t("District")}
          </label>
          <input
            type="text"
            id="district"
            className="form-input"
            placeholder={t("Enter district")}
          />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="state">
          {t("State")}
        </label>
        <select id="state" className="form-select">
          <option value=""> {t("Select your state")} </option>
          <option value="Andhra Pradesh">{t("Andhra Pradesh")}</option>
          <option value="Arunachal Pradesh">{t("Arunachal Pradesh")}</option>
          <option value="Assam">{t("Assam")}</option>
          <option value="Bihar">{t("Bihar")}</option>
          <option value="Chhattisgarh">{t("Chhattisgarh")}</option>
          <option value="Goa">{t("Goa")}</option>
          <option value="Gujarat">{t("Gujarat")}</option>
          <option value="Haryana">{t("Haryana")}</option>
          <option value="Himachal Pradesh">{t("Himachal Pradesh")}</option>
          <option value="Jharkhand">{t("Jharkhand")}</option>
          <option value="Karnataka">{t("Karnataka")}</option>
          <option value="Kerala">{t("Kerala")}</option>
          <option value="Madhya Pradesh">{t("Madhya Pradesh")}</option>
          <option value="Maharashtra">{t("Maharashtra")}</option>
          <option value="Manipur">{t("Manipur")}</option>
          <option value="Meghalaya">{t("Meghalaya")}</option>
          <option value="Mizoram">{t("Mizoram")}</option>
          <option value="Nagaland">{t("Nagaland")}</option>
          <option value="Odisha">{t("Odisha")}</option>
          <option value="Punjab">{t("Punjab")}</option>
          <option value="Rajasthan">{t("Rajasthan")}</option>
          <option value="Sikkim">{t("Sikkim")}</option>
          <option value="Tamil Nadu">{t("Tamil Nadu")}</option>
          <option value="Telangana">{t("Telangana")}</option>
          <option value="Tripura">{t("Tripura")}</option>
          <option value="Uttar Pradesh">{t("Uttar Pradesh")}</option>
          <option value="Uttarakhand">{t("Uttarakhand")}</option>
          <option value="West Bengal">{t("West Bengal")}</option>
        </select>
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="occupation">
          {t("What do you currently do?")}
        </label>
        <select id="occupation" className="form-select">
          <option value=""> {t("Select your occupation")} </option>
          <option value="farmer"> {t("Farmer")} </option>
          <option value="student"> {t("Student")} </option>
          <option value="shopkeeper"> {t("Shopkeeper")} </option>
          <option value="artisan"> {t("Artisan / Craftsperson")} </option>
          <option value="self_employed"> {t("Self-employed")} </option>
          <option value="worker"> {t("Worker")} </option>
          <option value="homemaker"> {t("Homemaker")} </option>
          <option value="service"> {t("Private / Government Service")} </option>
          <option value="other"> {t("Other")} </option>
        </select>
      </div>
      <div className="form-group">
        <label className="form-label">
          {t("What best describes your business situation?")}
        </label>
        <div className="status-options">
          <div className="status-option">
            <input
              type="radio"
              id="businessStarting"
              name="businessStatus"
              value="planning_to_start"
            />
            <label htmlFor="businessStarting">{t("Planning to start")}</label>
          </div>
          <div className="status-option">
            <input
              type="radio"
              id="businessRunning"
              name="businessStatus"
              value="running"
            />
            <label htmlFor="businessRunning"> {t("Already running")} </label>
          </div>
          <div className="status-option">
            <input
              type="radio"
              id="businessLooking"
              name="businessStatus"
              value="looking_for_support"
            />
            <label htmlFor="businessLooking">{t("Looking for support")}</label>
          </div>
        </div>
      </div>
      <div className="form-group" id="businessTypeGroup">
        <label className="form-label" htmlFor="businessType">
          {t("What type of business are you interested in?")}
        </label>
        <select id="businessType" className="form-select">
          <option value=""> {t("Select business type")} </option>
          <option value="agriculture"> {t("Agriculture / Farming")} </option>
          <option value="food"> {t("Food / Restaurant / Sweet Shop")} </option>
          <option value="retail"> {t("Retail / Shop")} </option>
          <option value="manufacturing"> {t("Manufacturing")} </option>
          <option value="handicraft"> {t("Handicraft / Artisan")} </option>
          <option value="services"> {t("Service Business")} </option>
          <option value="technology"> {t("Technology / Digital")} </option>
          <option value="transport"> {t("Transport")} </option>
          <option value="other"> {t("Other")} </option>
        </select>
      </div>
      <button
        type="submit"
        className="continue-button"
        id="continueButton"
        disabled={busy}
      >
        {t(label)}
      </button>
      <div className={"form-message " + message.type} id="formMessage">
        {t(message.text)}
      </div>
    </form>
  );
}
