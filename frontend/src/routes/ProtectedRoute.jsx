import { Navigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
export default function ProtectedRoute({ children, login = "/login" }) {
  const user = useAuth();
  if (user === undefined) return null;
  return user ? children : <Navigate to={login} replace />;
}
