import { useLanguage } from "@/i18n/Language";
export default function LoanForm({ submit }) {
  const { t } = useLanguage();
  return (
    <form id="loanForm" noValidate onSubmit={submit}>
      <div className="form-grid">
        <div className="form-row full">
          <label htmlFor="loan-purpose">
            {t("What do you need the loan for?")}
          </label>
          <select id="loan-purpose" name="loan-purpose" required>
            <option value="">{t("Select a purpose")}</option>
            <option value="Starting a new business">
              {t("Starting a new business")}
            </option>
            <option value="Expanding an existing business">
              {t("Expanding an existing business")}
            </option>
            <option value="Buying equipment">{t("Buying equipment")}</option>
            <option value="Working capital">{t("Working capital")}</option>
            <option value="Agriculture / Farming">
              {t("Agriculture / Farming")}
            </option>
            <option value="Other">{t("Other")}</option>
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="loan-amount"> {t("Approximate loan amount")} </label>
          <select id="loan-amount" name="loan-amount" required>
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
        <div className="form-row">
          <label htmlFor="business-status">
            {t("Current business status")}
          </label>
          <select id="business-status" name="business-status" required>
            <option value="">{t("Select status")}</option>
            <option value="Planning to start">{t("Planning to start")}</option>
            <option value="Already running a business">
              {t("Already running a business")}
            </option>
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="business-type"> {t("Business type")} </label>
          <select id="business-type" name="business-type" required>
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
          <label htmlFor="location"> {t("Location")} </label>
          <input
            id="location"
            name="location"
            type="text"
            required
            placeholder={t("Town / village, district, state")}
          />
        </div>
        <div className="form-row">
          <label htmlFor="existing-loan">
            {t("Do you have any existing loans?")}
          </label>
          <select id="existing-loan" name="existing-loan" required>
            <option value="">{t("Select an option")}</option>
            <option value="No">{t("No")}</option>
            <option value="Yes">{t("Yes")}</option>
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="monthly-income">
            {t("Approximate monthly income")}
          </label>
          <select id="monthly-income" name="monthly-income" required>
            <option value="">{t("Select income range")}</option>
            <option value="No regular income yet">
              {t("No regular income yet")}
            </option>
            <option value="Below ₹10,000">{t("Below ₹10,000")}</option>
            <option>₹10,000 – ₹25,000</option>
            <option>₹25,000 – ₹50,000</option>
            <option value="Above ₹50,000">{t("Above ₹50,000")}</option>
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="credit-history">
            {t("Do you know your credit score?")}
          </label>
          <select id="credit-history" name="credit-history" required>
            <option value="">{t("Select an option")}</option>
            <option value="Yes, I know my score">
              {t("Yes, I know my score")}
            </option>
            <option value="No, I don't know">{t("No, I don't know")}</option>
            <option value="I don't have a credit history">
              {t("I don't have a credit history")}
            </option>
          </select>
        </div>
      </div>
      <div className="actions">
        <button type="submit" className="primary-btn">
          {t("Find Loan Options →")}
        </button>
      </div>
      <p className="form-note">
        {t(
          "Samarth will use the information you provide to identify potentially relevant financing options. Final loan eligibility and approval are decided by the lender.",
        )}
      </p>
    </form>
  );
}
