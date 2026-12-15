import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, View } from "react-native";
import { router } from "expo-router";
import { Screen } from "~/components/screen";
import { BackButton } from "~/components/ui/back-button";

interface AuthPageProps {
  children: ReactNode;
  /** Show the round back button. `true` pops the stack, falling back to login. */
  back?: boolean;
  /** Custom back handler (overrides the default). */
  onBack?: () => void;
  /** Pinned below the scrolling content: the primary action area. */
  footer?: ReactNode;
}

const goBackOrLogin = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(auth)/login");
};

// True while the software keyboard is on screen.
function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(
      ios ? "keyboardWillShow" : "keyboardDidShow",
      () => setVisible(true),
    );
    const hide = Keyboard.addListener(
      ios ? "keyboardWillHide" : "keyboardDidHide",
      () => setVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

// Vendor auth scaffold: 24px side padding (the boards use 24, the shared
// AuthScreen uses 20), keyboard avoidance, optional back button and a pinned
// footer. While the keyboard is open the footer joins the scrolling content
// instead of staying pinned, so it can't cover the fields, their errors or the
// "Forgot password?" link in the space the keyboard leaves.
export function AuthPage({ children, back, onBack, footer }: AuthPageProps) {
  const keyboardVisible = useKeyboardVisible();
  const pinFooter = Boolean(footer) && !keyboardVisible;
  return (
    <View className="flex-1">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Screen
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            gap: 0,
          }}
        >
          {back || onBack ? (
            <BackButton onPress={onBack ?? goBackOrLogin} />
          ) : null}
          {children}
          {footer && keyboardVisible ? (
            <View className="mt-6 gap-3">{footer}</View>
          ) : null}
        </Screen>
        {footer && pinFooter ? (
          <View className="gap-3 px-6 pb-6">{footer}</View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
