import { RegisterScreen } from "@/features/auth/register/screen/register.screen";
import { BaseLayout } from "@/global/layout/base.layout";
const RegisterRoute = () => {
  return (
    <BaseLayout
      padding="none"
      scrollable={true}
      keyboard={true}
      keyboardBehavior={"height"}
    >
      <RegisterScreen />
    </BaseLayout>
  );
};

export default RegisterRoute;
