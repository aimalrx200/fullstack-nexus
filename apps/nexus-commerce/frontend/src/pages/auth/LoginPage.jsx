// apps/nexus-commerce/frontend/src/pages/auth/LoginPage.jsx

import { useNavigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { LoginForm } from "../../components/auth/LoginForm";
import { LoginFormSkeleton } from "../../components/feedback/LoginFormSkeleton";

export function LoginPage() {
  const navigate = useNavigate();

  // Auth query settled (success OR error) → show form
  // Auth query still loading on first mount → show skeleton
  const { isInitialized, isError } = useAuth();
  const isFirstLoad = !isInitialized && !isError;

  if (isFirstLoad) {
    return <LoginFormSkeleton />;
  }

  return (
    <LoginForm
      onSwitchToRegister={() => navigate("/register")}
      onSwitchToForgot={() => navigate("/forgot-password")}
    />
  );
}

export default LoginPage;
