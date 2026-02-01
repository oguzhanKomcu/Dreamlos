import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { Moon, Sparkles } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function WelcomeScreen() {
  const navigation = useNavigation();
  return (
    <LinearGradient
      colors={["#1a1a2e", "#16213e", "#0f3460"]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            <Moon size={80} color="#e94560" />
            <Sparkles
              size={30}
              color="#f5f5f5"
              style={styles.sparkle}
            />
          </View>

          <Text style={styles.title}>Rüya Yorumcusu</Text>
          <Text style={styles.subtitle}>
            Rüyalarınızın anlamını keşfedin
          </Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => navigation.navigate('Auth', { screen: 'Register' })}
              testID="register-button"
            >
              <LinearGradient
                colors={["#e94560", "#c23a5c"]}
                style={styles.gradientButton}
              >
                <Text style={styles.buttonText}>Kayıt Ol</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => navigation.navigate('Auth', { screen: 'Login' })}
              testID="login-button"
            >
              <Text style={styles.secondaryButtonText}>
                Zaten hesabım var
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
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
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  logoContainer: {
    marginBottom: 40,
    position: "relative",
  },
  sparkle: {
    position: "absolute",
    top: -10,
    right: -20,
  },
  title: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#f5f5f5",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: "#a8a8a8",
    marginBottom: 60,
    textAlign: "center",
  },
  buttonContainer: {
    width: "100%",
    gap: 15,
  },
  primaryButton: {
    width: "100%",
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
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
  secondaryButton: {
    width: "100%",
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#e94560",
  },
  secondaryButtonText: {
    color: "#e94560",
    fontSize: 18,
    fontWeight: "600",
  },
});