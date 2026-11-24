import { useTheme } from "@/global/providers/theme";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
    BaseLayoutProps,
    ScreenLayoutPadding,
} from "./types/base_layout.types";

const paddingVariants: Record<ScreenLayoutPadding, string> = {
  none: "",
  sm: "px-3",
  md: "px-5",
  lg: "px-7",
};

export const BaseLayout = ({
  children,
  scrollable = false,
  keyboard = false,
  edges = ["top", "bottom"],
  padding = "md",
  backgroundColor,
  keyboardOffset = 0,
  keyboardBehavior,
  className = "",
  contentContainerStyle,
}: BaseLayoutProps) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const resolvedBackground =
    backgroundColor ?? theme?.theme?.background ?? undefined;

  const safeAreaStyle = {
    paddingTop: edges.includes("top") ? insets.top : 0,
    paddingBottom: edges.includes("bottom") ? insets.bottom : 0,
    paddingLeft: edges.includes("left") ? insets.left : 0,
    paddingRight: edges.includes("right") ? insets.right : 0,
  };

  const renderBody = () => {
    if (scrollable) {
      return (
        <ScrollView
          className="flex-1"
          contentContainerClassName={`flex-grow ${paddingVariants[padding]}`}
          contentContainerStyle={[
            {
              paddingBottom: edges.includes("bottom") ? insets.bottom + 16 : 16,
            },
            contentContainerStyle,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={Platform.OS === "ios"}
        >
          {children}
        </ScrollView>
      );
    }

    return (
      <View
        className={`flex-1 ${paddingVariants[padding]}`}
        style={[
          {
            paddingBottom: edges.includes("bottom") ? insets.bottom : 0,
          },
          contentContainerStyle,
        ]}
      >
        {children}
      </View>
    );
  };

  const content = keyboard ? (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={
        keyboardBehavior ?? (Platform.OS === "ios" ? "padding" : "height")
      }
      keyboardVerticalOffset={keyboardOffset}
    >
      {renderBody()}
    </KeyboardAvoidingView>
  ) : (
    renderBody()
  );

  return (
    <View
      className={`flex-1 bg-background ${className}`}
      style={[
        {
          paddingTop: safeAreaStyle.paddingTop,
          paddingLeft: safeAreaStyle.paddingLeft,
          paddingRight: safeAreaStyle.paddingRight,
        },
        resolvedBackground
          ? { backgroundColor: resolvedBackground }
          : undefined,
      ]}
    >
      {content}
    </View>
  );
};
