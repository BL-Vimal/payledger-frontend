import { AuthShell } from "../components/AuthShell";
import { LoginForm } from "../components/LoginForm";
import { useLogin } from "../hooks/useLogin";

function LoginPage() {
  const {
    email,
    setEmail,
    password,
    setPassword,
    errorMsg,
    successBanner,
    isSubmitting,
    handleSubmit,
    handleDemoLogin,
    clearMessages,
  } = useLogin();

  return (
    <AuthShell
      title="Sign in to PayLedger"
      subtitle="Enter your credentials to access your Customer Wallet or Operations portal."
    >
      <LoginForm
        email={email}
        password={password}
        errorMsg={errorMsg}
        successBanner={successBanner}
        isSubmitting={isSubmitting}
        onEmailChange={(val) => {
          setEmail(val);
          clearMessages();
        }}
        onPasswordChange={(val) => {
          setPassword(val);
          clearMessages();
        }}
        onSubmit={handleSubmit}
        onDemoLogin={handleDemoLogin}
      />
    </AuthShell>
  );
}

export default LoginPage;
