import { AuthShell } from "../components/AuthShell";
import { RegisterForm } from "../components/RegisterForm";
import { useRegister } from "../hooks/useRegister";

function RegisterPage() {
  const {
    name,
    setName,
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
      subtitle="Register as a Customer or Operations user. You will be redirected to Sign In once registered."
    >
      <RegisterForm
        name={name}
        email={email}
        mobile={mobile}
        password={password}
        confirmPassword={confirmPassword}
        role={role}
        errorMsg={errorMsg}
        isSubmitting={isSubmitting}
        onNameChange={(val) => {
          setName(val);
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
