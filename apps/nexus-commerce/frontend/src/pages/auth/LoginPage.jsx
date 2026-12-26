// apps/nexus-commerce/frontend/src/pages/auth/LoginPage.jsx

import { useNavigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { LoginForm } from "../../components/auth/LoginForm";
import { LoginFormSkeleton } from "../../components/feedback/LoginFormSkeleton";
import { useDelayedLoading } from "../../hooks/useDelayedLoading";

export function LoginPage() {
  const navigate = useNavigate();

  // 1. Auth initialization state
  const { isInitialized, isError } = useAuth();
  const isFirstLoad = !isInitialized && !isError;

  // 2. Delayed loading state
  const showSkeleton = useDelayedLoading(isFirstLoad, {
    delay: 150,
    minDuration: 300,
  });

  // 3. Render Skeleton during first initialization load only
  if (isFirstLoad && showSkeleton) {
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
