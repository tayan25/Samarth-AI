import { useLanguage } from "@/i18n/Language";
export default function BusinessForm({ submit }) {
  const { t } = useLanguage();
  return (
    <form id="startForm" noValidate onSubmit={submit}>
      <div className="form-grid">
        <div className="form-row full">
          <label htmlFor="idea">
            {t("Business idea / What do you want to start?")}
          </label>
          <input
            id="idea"
            name="idea"
            type="text"
            required
            placeholder={t("e.g., small grocery shop, milk collection centre")}
          />
        </div>
        <div className="form-row">
          <label htmlFor="location">{t("Location")}</label>
          <input
            id="location"
            name="location"
            type="text"
            required
            placeholder={t("Town / village, district")}
          />
        </div>
        <div className="form-row">
          <label htmlFor="type">{t("Business type")}</label>
          <select id="type" name="type" required>
            <option value="">{t("Select a type")}</option>
            <option value="Shop">{t("Shop")}</option>
            <option value="Food business">{t("Food business")}</option>
            <option value="Farming / Agriculture">
              {t("Farming / Agriculture")}
            </option>
            <option value="Service business">{t("Service business")}</option>
            <option value="Manufacturing">{t("Manufacturing")}</option>
            <option value="Other">{t("Other")}</option>
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="investment">{t("Approximate investment")}</label>
          <select id="investment" name="investment" required>
            <option value="">{t("Select an amount")}</option>
            <option value="Below ₹50,000">{t("Below ₹50,000")}</option>
            <option value="₹50,000 – ₹1 lakh">{t("₹50,000 – ₹1 lakh")}</option>
            <option value="₹1 lakh – ₹5 lakh">{t("₹1 lakh – ₹5 lakh")}</option>
            <option value="₹5 lakh – ₹10 lakh">
              {t("₹5 lakh – ₹10 lakh")}
            </option>
            <option value="Above ₹10 lakh">{t("Above ₹10 lakh")}</option>
          </select>
        </div>
        <div className="form-row full">
          <label htmlFor="existing">
            {t("Do you already have a business?")}
          </label>
          <select id="existing" name="existing" required>
            <option value="">{t("Select")}</option>
            <option value="No, I'm starting from scratch">
              {t("No, I'm starting from scratch")}
            </option>
            <option value="Yes, I already have a small business">
              {t("Yes, I already have a small business")}
            </option>
          </select>
        </div>
      </div>
      <div className="actions">
        <button type="submit" className="primary-btn">
          {t("Continue →")}
        </button>
      </div>
    </form>
  );
}
