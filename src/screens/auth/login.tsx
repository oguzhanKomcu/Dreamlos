import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { ArrowLeft, Mail, Lock } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/providers/AuthProvider";
import { useLocale } from "@/providers/LocaleProvider";
import ErrorModal from "@/components/ErrorModal";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const { t } = useLocale();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const navigation = useNavigation<any>();

  const handleLogin = async () => {
    if (!email || !password) {
      const msg = t('error_fill_all');
      setErrorMsg(msg);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      await login(email, password);
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch (error) {
      const message = (error as { message?: string } | null)?.message ?? t('login_failed');
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch {
      const msg = t('google_login_failed');
      setErrorMsg(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={["#1a1a2e", "#16213e", "#0f3460"]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            testID="back-button"
          >
            <ArrowLeft size={24} color="#f5f5f5" />
          </TouchableOpacity>

          <View style={styles.content}>
            <Text style={styles.title}>{t('login_welcome')}</Text>
            <Text style={styles.subtitle}>{t('login_continue')}</Text>

            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <Mail size={20} color="#a8a8a8" />
                <TextInput
                  style={styles.input}
                  placeholder={t('email')}
                  placeholderTextColor="#666"
                  value={email}
                  onChangeText={(v) => { setEmail(v); setErrorMsg(null); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  testID="email-input"
                />
              </View>

              <View style={styles.inputWrapper}>
                <Lock size={20} color="#a8a8a8" />
                <TextInput
                  style={styles.input}
                  placeholder={t('password')}
                  placeholderTextColor="#666"
                  value={password}
                  onChangeText={(v) => { setPassword(v); setErrorMsg(null); }}
                  secureTextEntry
                  testID="password-input"
                />
              </View>
            </View>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={loading || googleLoading}
              testID="login-button"
            >
              <LinearGradient
                colors={["#e94560", "#c23a5c"]}
                style={styles.gradientButton}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>{t('login')}</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{t('or')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.googleButton}
              onPress={handleGoogleLogin}
              disabled={loading || googleLoading}
              testID="google-login-button"
            >
              {googleLoading ? (
                <ActivityIndicator color="#333" />
              ) : (
                <>
                  <View style={styles.googleIcon}>
                    <Text style={styles.googleIconText}>G</Text>
                  </View>
                  <Text style={styles.googleButtonText}>{t('login_google')}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.replace("Register")}
              testID="register-link"
            >
              <Text style={styles.linkText}>
                {t('no_account')}<Text style={styles.linkHighlight}>{t('sign_up')}</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ErrorModal
        visible={!!errorMsg}
        message={errorMsg}
        onClose={() => setErrorMsg(null)}
        buttonText={t('nd_ok')}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  backButton: {
    position: "absolute",
    top: 60,
    left: 20,
    zIndex: 1,
    padding: 10,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#f5f5f5",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#a8a8a8",
    marginBottom: 40,
  },
  inputContainer: {
    gap: 15,
    marginBottom: 30,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 56,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    color: "#f5f5f5",
    fontSize: 16,
  },
  loginButton: {
    width: "100%",
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
    marginBottom: 20,
  },
  gradientButton: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  linkText: {
    color: "#a8a8a8",
    textAlign: "center",
    fontSize: 14,
  },
  linkHighlight: {
    color: "#e94560",
    fontWeight: "600",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  dividerText: {
    color: "#a8a8a8",
    marginHorizontal: 15,
    fontSize: 14,
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 28,
    height: 56,
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  googleIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#4285f4",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  googleIconText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  googleButtonText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "600",
  },
});