import { useLanguage } from "@/i18n/Language";
export default function LoginForm({ login }) {
  const { t } = useLanguage();
  return (
    <div
      id="loginScreen"
      className={login.sent ? "login-screen hidden" : "login-screen"}
    >
      <div className="login-intro">
        <h1> {t("Welcome to Samarth")} </h1>
        <p>
          {t(
            "Sign in to get personalized guidance for your entrepreneurial journey.",
          )}
        </p>
      </div>
      <form id="phoneForm" onSubmit={login.send}>
        <div className="form-group">
          <label htmlFor="phone" className="form-label">
            {t("Mobile number")}
          </label>
          <div className="phone-wrapper">
            <div className="country-code"> +91 </div>
            <input
              id="phone"
              className="phone-input"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength="24"
              disabled={!!login.busy || login.available === false}
              placeholder={t("Enter 10-digit number")}
              required
              ref={login.phoneRef}
            />
          </div>
        </div>
        {login.available === false && (
          <p className="phone-notice" role="status">
            {t("SMS login is unavailable. Please use Google.")}
          </p>
        )}
        {login.error && !login.sent && (
          <p className="phone-notice" role="alert">
            {login.error}
          </p>
        )}
        <button
          type="submit"
          className="primary-button"
          disabled={!!login.busy || !login.available}
        >
          {t(login.busy === "send" ? "Sending OTP..." : "Send OTP →")}
        </button>
      </form>
      <div className="divider"> {t("OR")} </div>
      <button
        type="button"
        id="googleButton"
        disabled={!!login.busy}
        className="google-button"
        onClick={login.google}
      >
        <span className="google-icon" aria-hidden="true">
          G
        </span>{" "}
        {t("Continue with Google")}
      </button>
      <div className="terms">
        {t("By continuing, you agree to Samarth's")}{" "}
        <a href="#">{t("Terms")}</a> {t("and")}{" "}
        <a href="#">{t("Privacy Policy")}</a>.
      </div>
    </div>
  );
}
