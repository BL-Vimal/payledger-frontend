import { AuthShell } from "../components/AuthShell";
import { LoginForm } from "../components/LoginForm";
import { useLogin } from "../hooks/useLogin";

function LoginPage() {
  const {
    username,
    setUsername,
    password,
    setPassword,
    realm,
    setRealm,
    errorMsg,
    successBanner,
    isSubmitting,
    handleSubmit,
    clearMessages,
  } = useLogin();

  return (
    <AuthShell
      title="Sign in to PayLedger"
      subtitle="Select your portal realm and sign in with your Keycloak username and password."
    >
      <LoginForm
        username={username}
        password={password}
        realm={realm}
        errorMsg={errorMsg}
        successBanner={successBanner}
        isSubmitting={isSubmitting}
        onUsernameChange={(val) => {
          setUsername(val);
          clearMessages();
        }}
        onPasswordChange={(val) => {
          setPassword(val);
          clearMessages();
        }}
        onRealmChange={(nextRealm) => {
          setRealm(nextRealm);
          clearMessages();
        }}
        onSubmit={handleSubmit}
      />
    </AuthShell>
  );
}

export default LoginPage;
