import { GetBarbershopsScreen } from "@/features/getBarbershops";
import { BaseLayout } from "@/global/layout/base.layout";
import { useAuthStore } from "@/global/stores";
import { router } from "expo-router";
import { Button } from "react-native";

const Home = () => {
  const { logout } = useAuthStore();

  return (
    <>
      <BaseLayout padding="none">
        <GetBarbershopsScreen />
        <Button
          title="back"
          onPress={() => {
            router.push("/login");
            setTimeout(() => {
              logout();
            }, 480);
          }}
        />
      </BaseLayout>
    </>
  );
};
export default Home;
