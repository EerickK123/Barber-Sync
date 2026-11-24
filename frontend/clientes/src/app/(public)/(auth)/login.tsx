import LoginScreen from "@/features/auth/login/screen/login.screen";
import { BaseLayout } from "@/global/layout/base.layout";

const LoginRoute = () => {
  return (

    <BaseLayout padding="none" scrollable={true} keyboard={true}  keyboardBehavior={"padding"}> 
      <LoginScreen />
    </BaseLayout>
  );
};

export default LoginRoute;
