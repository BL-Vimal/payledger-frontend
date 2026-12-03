import { AuthShell } from "../components/AuthShell";
import { RegisterForm } from "../components/RegisterForm";
import { useRegister } from "../hooks/useRegister";

function RegisterPage() {
  const {
    firstName,
    setFirstName,
    lastName,
    setLastName,
    username,
    setUsername,
    email,
    setEmail,
    mobile,
    setMobile,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    role,
    setRole,
    errorMsg,
    isSubmitting,
    handleSubmit,
    clearError,
  } = useRegister();

  return (
    <AuthShell
      title="Create your account"
      subtitle="Register in the PayLedger customer realm. You will be redirected to Sign In once created."
    >
      <RegisterForm
        firstName={firstName}
        lastName={lastName}
        username={username}
        email={email}
        mobile={mobile}
        password={password}
        confirmPassword={confirmPassword}
        role={role}
        errorMsg={errorMsg}
        isSubmitting={isSubmitting}
        onFirstNameChange={(val) => {
          setFirstName(val);
          clearError();
        }}
        onLastNameChange={(val) => {
          setLastName(val);
          clearError();
        }}
        onUsernameChange={(val) => {
          setUsername(val);
          clearError();
        }}
        onEmailChange={(val) => {
          setEmail(val);
          clearError();
        }}
        onMobileChange={(val) => {
          setMobile(val);
          clearError();
        }}
        onPasswordChange={(val) => {
          setPassword(val);
          clearError();
        }}
        onConfirmPasswordChange={(val) => {
          setConfirmPassword(val);
          clearError();
        }}
        onRoleChange={(nextRole) => {
          setRole(nextRole);
          clearError();
        }}
        onSubmit={handleSubmit}
      />
    </AuthShell>
  );
}

export default RegisterPage;
