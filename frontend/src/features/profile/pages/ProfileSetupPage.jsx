import { LanguagePicker, useLanguage } from "@/i18n/Language";
import Brand from "@/components/common/Brand";
import ProfileForm from "@/features/profile/components/ProfileForm";
import MainLayout from "@/layouts/MainLayout";
import css from "./ProfileSetupPage.css?raw";
import { useProfileSetup } from "../hooks/useProfileSetup";
export default function ProfileSetupPage() {
  const { t } = useLanguage();
  const { user, save, back, busy, label, message } = useProfileSetup();
  return (
    <MainLayout title="Complete Your Profile — Samarth AI" css={css}>
      <div className="profile-page">
        <header className="page-header">
          <div className="brand">
            <Brand />
          </div>
          <button
            type="button"
            className="back-link"
            id="backButton"
            onClick={back}
          >
            {t("← Back")}
          </button>
          <LanguagePicker />
        </header>
        <main className="profile-main">
          <section className="profile-card">
            <div className="profile-icon"> 📋 </div>
            <h1 className="profile-title"> {t("Tell Us About Yourself")} </h1>
            <p className="profile-subtitle">
              {t(
                "Help Samarth understand your needs so we can provide more relevant business guidance, government schemes and financial support.",
              )}
            </p>
            <ProfileForm
              user={user}
              save={save}
              busy={busy}
              label={label}
              message={message}
            />
            <p className="profile-note">
              {t(
                "Your information is used only to personalize your Samarth experience and recommendations.",
              )}
            </p>
          </section>
        </main>
      </div>
    </MainLayout>
  );
}
