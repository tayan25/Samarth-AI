import {Photo} from "@/access/Preferences";
import AuthLayout from "@/layouts/AuthLayout";
import { BrandMark } from "@/components/common/Brand";
import photograph from "@/assets/images/sowing.jpg";
import MainLayout from "@/layouts/MainLayout";
import css from "./LoginPage.css?raw";
import { useLogin } from "../hooks/useLogin";
import LoginForm from "@/features/auth/components/LoginForm";
import OtpForm from "@/features/auth/components/OtpForm";
export default function LoginPage() {
  const login = useLogin();
  return (
    <MainLayout title="Login — Samarth AI" css={css}>
      <AuthLayout>
        <main className="login-main">
          <Photo
            className="login-photo"
            src={photograph}
            alt=""
            loading="eager" fetchPriority="high"
          />
          <div className="login-card">
            <BrandMark />
            <LoginForm login={login} />
            <OtpForm login={login} />
          </div>
        </main>
      </AuthLayout>
    </MainLayout>
  );
}
