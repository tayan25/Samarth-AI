import { useLanguage } from "@/i18n/Language";
import ProfileFields from "../components/ProfileFields";
import FarmPanel from "../components/FarmPanel";
import { useAuth } from "@/features/auth/hooks/useAuth";
import MainLayout from "@/layouts/MainLayout";
import { LoadingLine } from "@/components/common/Motion";
import css from "./ProfilePage.css?raw";
import { useProfile } from "../hooks/useProfile";
import PageHeader from "@/components/navigation/PageHeader";
import { SectionFooter } from "@/layouts/SectionLayout";
export default function ProfilePage() {
  const { t } = useLanguage();
  const user = useAuth();
  const { profile, error, name, email, values } = useProfile();
  return (
    <MainLayout title="My Profile | Samarth AI" css={css}>
      <div className="profile-page">
        <PageHeader />
        <main className="profile-main">
          <section className="profile-title">
            <div className="profile-badge"> {t("👤 My Profile")} </div>
            <h1>
              {t("Your")} <em>{t("Samarth")}</em> {t("profile.")}
            </h1>
            <p>
              {t(
                "Your information helps Samarth provide more relevant guidance and recommendations for your needs.",
              )}
            </p>
          </section>
          <section className="profile-card">
            <div className="profile-card-header">
              <div className="profile-avatar" id="profileAvatar">
                {name?.charAt(0).toUpperCase() || "?"}
              </div>
              <div>
                <h2 id="profileName">{name || t("Loading...")}</h2>
                <p id="profileEmail">
                  {email || t("Loading profile information...")}
                </p>
              </div>
            </div>
            <div
              id="profileLoading"
              className="profile-loading"
              style={{ display: profile || error ? "none" : undefined }}
            >
              <LoadingLine>{t("Loading your profile...")}</LoadingLine>
            </div>
            <div
              id="profileError"
              className="profile-error"
              style={{ display: error ? "block" : "none" }}
            >
              {t(error)}
            </div>
            <div
              id="profileContent"
              style={{ display: profile ? "block" : "none" }}
            >
              <ProfileFields values={values} />
              <div className="profile-status">
                {t(
                  "🌱 Your profile information is used to make Samarth's guidance more relevant to you.",
                )}
              </div>
            </div>
          </section>
          {user && <FarmPanel key={user.id} id={user.id} />}
        </main>
        <SectionFooter prefix="profile" />
      </div>
    </MainLayout>
  );
}
