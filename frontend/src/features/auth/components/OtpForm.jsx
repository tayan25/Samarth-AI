import { useLanguage } from "@/i18n/Language";
export default function OtpForm({ login }) {
  const { t } = useLanguage();
  return (
    <div
      id="otpScreen"
      className={login.sent ? "otp-screen active" : "otp-screen"}
    >
      <div className="login-intro">
        <h1> {t("Verify your number")} </h1>
      </div>
      <p className="otp-message">
        {t("We sent a verification code to")} <br />
        <span id="displayPhone" className="otp-phone">
          {login.displayPhone}
        </span>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          login.verify();
        }}
      >
        <div className="otp-inputs" id="otpInputs">
          {login.digits.map((digit, i) => (
            <input
              key={i}
              className="otp-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              aria-label={t("Verify your number") + " " + (i + 1) + "/6"}
              readOnly={!!login.busy}
              onFocus={(e) => e.target.select()}
              onPaste={(e) => {
                e.preventDefault();
                login.changeDigit(i, e.clipboardData.getData("text"));
              }}
              autoComplete={i === 0 ? "one-time-code" : undefined}
              value={digit}
              ref={(el) => {
                login.boxes.current[i] = el;
              }}
              onChange={(event) => login.changeDigit(i, event.target.value)}
              onKeyDown={(event) => login.moveBack(event, i)}
            />
          ))}
        </div>
        {login.sent && login.error && (
          <p role="alert" className="phone-notice">
            {login.error}
          </p>
        )}
        <button
          type="submit"
          id="verifyButton"
          className="primary-button"
          disabled={!!login.busy}
        >
          {t(login.busy === "verify" ? "Verifying..." : "Verify OTP →")}
        </button>
      </form>
      <div className="resend">
        {t(" Didn't receive the code? ")}
        <button
          type="button"
          id="resendButton"
          onClick={login.resend}
          disabled={!!login.busy || login.remaining > 0}
        >
          {t(login.busy === "resend" ? "Sending..." : " Resend OTP ")}
          {login.remaining > 0 &&
            " (" +
              Math.floor(login.remaining / 60) +
              ":" +
              String(login.remaining % 60).padStart(2, "0") +
              ")"}
        </button>
      </div>
      <button
        type="button"
        id="changeNumberButton"
        className="change-number"
        onClick={login.reset}
        disabled={!!login.busy}
      >
        {t("← Change mobile number")}
      </button>
    </div>
  );
}
