import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
  FlatList,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { ArrowLeft, Mail, Lock, User, Calendar, MapPin, Phone, AtSign } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/providers/AuthProvider";
import PhoneInputComponent from "@/components/PhoneInput";
import { COUNTRIES, type CountryDialCode } from "@/constants/countries";
import ErrorModal from "@/components/ErrorModal";
import { useLocale } from "@/providers/LocaleProvider";

function isValidEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
  return re.test(email.trim());
}

function pad2(n: number): string { return n < 10 ? `0${n}` : String(n); }
function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}
function calculateAge(isoDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split("-").map((v) => Number(v));
  const birth = new Date(y, m - 1, d);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const mo = today.getMonth() - birth.getMonth();
  if (mo < 0 || (mo === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export default function RegisterScreen() {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [birthday, setBirthday] = useState<string>("");
  const [birthdayModal, setBirthdayModal] = useState<boolean>(false);
  const now = new Date();
  const [bYear, setBYear] = useState<number>(now.getFullYear() - 18);
  const [bMonth, setBMonth] = useState<number>(1);
  const [bDay, setBDay] = useState<number>(1);
  const [addressCountry, setAddressCountry] = useState<string>("");
  const [addressCity, setAddressCity] = useState<string>("");
  const [phoneCountry, setPhoneCountry] = useState<CountryDialCode>(COUNTRIES.find(c => c.code === "TR") ?? COUNTRIES[0]);
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [countryModal, setCountryModal] = useState<boolean>(false);
  const [countrySearch, setCountrySearch] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [passwordMatchError, setPasswordMatchError] = useState<string | null>(null);
  const { register } = useAuth();
  const { t } = useLocale();
  const navigation = useNavigation<any>();

  const openBirthday = useCallback(() => {
    if (birthday) {
      const parts = birthday.split("-");
      if (parts.length === 3) {
        const y = Number(parts[0]);
        const m = Number(parts[1]);
        const d = Number(parts[2]);
        if (!Number.isNaN(y) && !Number.isNaN(m) && !Number.isNaN(d)) {
          setBYear(y);
          setBMonth(m);
          setBDay(d);
        }
      }
    }
    setBirthdayModal(true);
  }, [birthday]);

  const confirmBirthday = useCallback(() => {
    const maxDay = getDaysInMonth(bYear, bMonth);
    const safeDay = Math.min(bDay, maxDay);
    const formatted = `${bYear}-${pad2(bMonth)}-${pad2(safeDay)}`;
    const age = calculateAge(formatted);
    if (age !== null && age < 18) {
      setErrorMessage(t('error_fill_all'));
      return;
    }
    setBirthday(formatted);
    setBirthdayModal(false);
  }, [bYear, bMonth, bDay]);

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    const arr: number[] = [];
    for (let y = current; y >= 1900; y--) arr.push(y);
    return arr;
  }, []);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const days = useMemo(() => {
    const count = getDaysInMonth(bYear, bMonth);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [bYear, bMonth]);

  const isValidBirthday = useMemo(() => {
    if (!birthday) return true;
    const m = /^\d{4}-\d{2}-\d{2}$/.test(birthday);
    return m;
  }, [birthday]);

  const passwordsMatch = useMemo(() => {
    if (!password && !confirmPassword) return true;
    return password === confirmPassword;
  }, [password, confirmPassword]);

  const handleRegister = async () => {
    if (!name || !email || !username || !password || !confirmPassword) {
      setErrorMessage(t('error_fill_all'));
      return;
    }

    if (!isValidEmail(email)) {
      setErrorMessage(t('error_fill_all'));
      return;
    }

    if (!isValidBirthday) {
      setErrorMessage(t('error_fill_all'));
      return;
    }

    const uname = username.trim();
    if (uname.length < 3) {
      setErrorMessage(t('error_fill_all'));
      return;
    }
    if (!/^[a-zA-Z0-9_.]+$/.test(uname)) {
      setErrorMessage(t('error_fill_all'));
      return;
    }

    if (birthday) {
      const age = calculateAge(birthday);
      if (age !== null && age < 18) {
        setErrorMessage(t('error_fill_all'));
        return;
      }
    }

    if (!passwordsMatch) {
      setErrorMessage(t('error_fill_all'));
      return;
    }

    if (password.length < 6) {
      setErrorMessage(t('error_fill_all'));
      return;
    }

    setLoading(true);
    try {
      await register({
        email,
        password,
        name,
        username: uname,
        birthday: birthday.trim() || undefined,
        addressCountry: addressCountry || undefined,
        addressCity: addressCity.trim() || undefined,
        phoneCountryCode: phoneCountry?.dialCode ?? undefined,
        phoneNumber: phoneNumber.trim() || undefined,
      });
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch (error) {
      const message = error instanceof Error ? error.message : t('unknown_error');
      setErrorMessage(message);
    } finally {
      setLoading(false);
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
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              testID="back-button"
            >
              <ArrowLeft size={24} color="#f5f5f5" />
            </TouchableOpacity>

            <View style={styles.content}>
              <Text style={styles.title}>Hesap Oluştur</Text>
              <Text style={styles.subtitle}>Rüya yolculuğunuza başlayın</Text>

              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <User size={20} color="#a8a8a8" />
                  <TextInput
                    style={styles.input}
                    placeholder="Ad Soyad"
                    placeholderTextColor="#666"
                    value={name}
                    onChangeText={setName}
                    testID="name-input"
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <AtSign size={20} color="#a8a8a8" />
                  <TextInput
                    style={styles.input}
                    placeholder="Kullanıcı Adı"
                    placeholderTextColor="#666"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                    autoCorrect={false}
                    testID="username-input"
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Mail size={20} color="#a8a8a8" />
                  <TextInput
                    style={styles.input}
                    placeholder="E-posta"
                    placeholderTextColor="#666"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    testID="email-input"
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Calendar size={20} color="#a8a8a8" />
                  <TouchableOpacity style={styles.birthdayBtn} onPress={openBirthday} testID="birthday-button">
                    <Text style={[styles.inputText, !birthday && styles.placeholderText]}>
                      {birthday ? birthday : "Doğum tarihi seçin"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.inputWrapper}>
                  <MapPin size={20} color="#a8a8a8" />
                  <TouchableOpacity style={styles.addressCountryBtn} onPress={() => setCountryModal(true)} testID="address-country-button">
                    <Text style={styles.addressCountryText}>{addressCountry ? addressCountry : "Ülke seçin"}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.inputWrapper}>
                  <MapPin size={20} color="#a8a8a8" />
                  <TextInput
                    style={styles.input}
                    placeholder="Şehir"
                    placeholderTextColor="#666"
                    value={addressCity}
                    onChangeText={setAddressCity}
                    autoCapitalize="words"
                    testID="city-input"
                  />
                </View>

                <View style={styles.inputWrapperNoPad}>
                  <Phone size={20} color="#a8a8a8" />
                  <View style={styles.phoneContainer}>
                    <PhoneInputComponent
                      country={phoneCountry}
                      onSelectCountry={setPhoneCountry}
                      value={phoneNumber}
                      onChangeText={setPhoneNumber}
                      placeholder="Telefon numarası"
                      testID="phone"
                    />
                  </View>
                </View>

                <View style={styles.inputWrapper}>
                  <Lock size={20} color="#a8a8a8" />
                  <TextInput
                    style={styles.input}
                    placeholder="Şifre"
                    placeholderTextColor="#666"
                    value={password}
                    onChangeText={(t: string) => {
                      setPassword(t);
                      if (confirmPassword.length > 0) {
                        setPasswordMatchError(t === confirmPassword ? null : "Şifreler eşleşmiyor");
                      }
                    }}
                    secureTextEntry
                    testID="password-input"
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Lock size={20} color="#a8a8a8" />
                  <TextInput
                    style={styles.input}
                    placeholder="Şifre Tekrar"
                    placeholderTextColor="#666"
                    value={confirmPassword}
                    onChangeText={(t: string) => {
                      setConfirmPassword(t);
                      setPasswordMatchError(password === t ? null : "Şifreler eşleşmiyor");
                    }}
                    secureTextEntry
                    testID="confirm-password-input"
                  />
                </View>
                {!!passwordsMatch ? null : (
                  <Text style={styles.inlineError} testID="password-mismatch-text">Şifreler eşleşmiyor</Text>
                )}
              </View>

              <TouchableOpacity
                style={styles.registerButton}
                onPress={handleRegister}
                disabled={loading}
                testID="register-button"
              >
                <LinearGradient
                  colors={["#e94560", "#c23a5c"]}
                  style={styles.gradientButton}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Kayıt Ol</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.replace("Login")}
                testID="login-link"
              >
                <Text style={styles.linkText}>
                  Zaten hesabınız var mı? <Text style={styles.linkHighlight}>Giriş Yapın</Text>
                </Text>
              </TouchableOpacity>
            </View>

            <Modal visible={countryModal} transparent animationType={Platform.OS === "web" ? "none" : "slide"} onRequestClose={() => setCountryModal(false)}>
              <View style={modalStyles.backdrop}>
                <View style={modalStyles.card}>
                  <Text style={modalStyles.title}>Ülke Seçimi</Text>
                  <TextInput
                    style={modalStyles.search}
                    placeholder="Ara"
                    placeholderTextColor="#777"
                    value={countrySearch}
                    onChangeText={setCountrySearch}
                  />
                  <ScrollView style={modalStyles.list}>
                    {COUNTRIES.filter((c) => c.name.toLowerCase().includes(countrySearch.toLowerCase())).map((c) => (
                      <TouchableOpacity key={c.code} style={modalStyles.row} onPress={() => { setAddressCountry(c.name); setCountryModal(false); }} testID={"address-country-" + c.code}>
                        <Text style={modalStyles.flag}>{c.flag}</Text>
                        <Text style={modalStyles.rowText}>{c.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <TouchableOpacity style={modalStyles.closeBtn} onPress={() => setCountryModal(false)}>
                    <Text style={modalStyles.closeText}>Kapat</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            <Modal visible={birthdayModal} transparent animationType={Platform.OS === "web" ? "none" : "slide"} onRequestClose={() => setBirthdayModal(false)}>
              <View style={modalStyles.backdrop}>
                <View style={modalStyles.card}>
                  <Text style={modalStyles.title}>Doğum Tarihi</Text>
                  <View style={styles.wheelsRow}>
                    <View style={styles.wheel}>
                      <FlatList
                        data={years}
                        keyExtractor={(item) => String(item)}
                        renderItem={({ item }) => (
                          <TouchableOpacity style={styles.wheelItem} onPress={() => setBYear(item)} testID={"year-" + item}>
                            <Text style={[styles.wheelText, item === bYear && styles.wheelTextActive]}>{item}</Text>
                          </TouchableOpacity>
                        )}
                      />
                    </View>
                    <View style={styles.wheel}>
                      <FlatList
                        data={months}
                        keyExtractor={(item) => String(item)}
                        renderItem={({ item }) => (
                          <TouchableOpacity style={styles.wheelItem} onPress={() => setBMonth(item)} testID={"month-" + item}>
                            <Text style={[styles.wheelText, item === bMonth && styles.wheelTextActive]}>{pad2(item)}</Text>
                          </TouchableOpacity>
                        )}
                      />
                    </View>
                    <View style={styles.wheel}>
                      <FlatList
                        data={days}
                        keyExtractor={(item) => String(item)}
                        renderItem={({ item }) => (
                          <TouchableOpacity style={styles.wheelItem} onPress={() => setBDay(item)} testID={"day-" + item}>
                            <Text style={[styles.wheelText, item === bDay && styles.wheelTextActive]}>{pad2(item)}</Text>
                          </TouchableOpacity>
                        )}
                      />
                    </View>
                  </View>
                  <TouchableOpacity style={modalStyles.closeBtn} onPress={confirmBirthday} testID="birthday-confirm">
                    <Text style={modalStyles.closeText}>Tamam</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
            <ErrorModal
              visible={!!errorMessage}
              message={errorMessage}
              onClose={() => setErrorMessage(null)}
              title={t('error_warning')}
              buttonText={t('nd_ok')}
            />
          </ScrollView>
        </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  backButton: {
    position: "absolute",
    top: 20,
    left: 20,
    zIndex: 1,
    padding: 10,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingTop: 60,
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
  inputText: {
    color: "#f5f5f5",
    fontSize: 16,
  },
  placeholderText: {
    color: "#666",
  },
  birthdayBtn: {
    flex: 1,
    height: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  inputWrapperNoPad: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 12,
    paddingHorizontal: 10,
    height: 56,
  },
  phoneContainer: {
    flex: 1,
    marginLeft: 10,
  },
  addressCountryBtn: {
    flex: 1,
    height: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  addressCountryText: {
    color: "#f5f5f5",
    fontSize: 16,
  },
  registerButton: {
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
  inlineError: {
    color: "#ff6b6b",
    fontSize: 13,
    marginTop: -8,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  wheelsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    marginBottom: 10,
  },
  wheel: {
    flex: 1,
    height: 200,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 10,
  },
  wheelItem: {
    paddingVertical: 10,
    alignItems: "center",
  },
  wheelText: {
    color: "#a8a8a8",
    fontSize: 16,
  },
  wheelTextActive: {
    color: "#f5f5f5",
    fontWeight: "700",
  },
});

const modalStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    padding: 16,
  },
  list: {
    maxHeight: 300,
  },
  title: {
    color: "#f5f5f5",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
  },
  search: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: "#f5f5f5",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  flag: {
    fontSize: 18,
    marginRight: 8,
  },
  rowText: {
    color: "#f5f5f5",
    fontSize: 14,
  },
  closeBtn: {
    alignSelf: "center",
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#e94560",
  },
  closeText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});
