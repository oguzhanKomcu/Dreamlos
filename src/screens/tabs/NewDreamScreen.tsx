import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Switch,
  Modal,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { Sparkles, Hash, FileText, Globe, ShieldAlert } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { useDreams } from "@/providers/DreamProvider";
import { useLocale } from "@/providers/LocaleProvider";
import ErrorModal from "@/components/ErrorModal";

const DREAM_CATEGORIES_TR = ["Kâbus", "Romantik", "Macera", "Aile", "İş", "Seyahat", "Hayvanlar", "Diğer"] as const;
const DREAM_CATEGORIES_EN = ["Nightmare", "Romance", "Adventure", "Family", "Work", "Travel", "Animals", "Other"] as const;

export default function NewDreamScreen() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [isPublic, setIsPublic] = useState<boolean>(false);
  const [isAnonymous, setIsAnonymous] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { addDream } = useDreams();
  const { t, locale } = useLocale();
  const navigation = useNavigation<any>();

  const handleSubmit = async () => {
    console.log('handleSubmit called', { title, category, content });

    if (!title.trim()) {
      console.log('Title validation failed');
      setErrorMessage(t('nd_error_missing_title'));
      return;
    }

    if (!category) {
      console.log('Category validation failed');
      setErrorMessage(t('nd_error_missing_category'));
      return;
    }

    if (!content.trim()) {
      console.log('Content validation failed');
      setErrorMessage(t('nd_error_missing_content'));
      return;
    }

    if (content.length < 50) {
      setErrorMessage(t('nd_error_short'));
      return;
    }

    if (content.length > 300) {
      setErrorMessage(t('nd_error_too_long'));
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const dreamId = await addDream({
        title: title.trim(),
        content: content.trim(),
        category: category || (locale === 'tr' ? 'Diğer' : 'Other'),
        isPublic,
        isAnonymous,
      });

      setTitle("");
      setContent("");
      setCategory("");
      setIsAnonymous(true);
      setLoading(false);

      navigation.navigate("DreamDetail", { id: dreamId });
    } catch (error) {
      console.error('Save error:', error);
      setErrorMessage(t('nd_error_save_failed'));
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={["#1a1a2e", "#16213e"]}
      style={styles.container}
    >
      {loading && (
        <Modal
          visible={true}
          transparent
          animationType="fade"
        >
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color="#e94560" />
              <Text style={styles.loadingText}>{t('nd_interpreting')}</Text>
              <Text style={styles.loadingSubText}>{t('nd_please_wait')}</Text>
            </View>
          </View>
        </Modal>
      )}

      <ErrorModal
        visible={!!errorMessage}
        message={errorMessage}
        onClose={() => setErrorMessage(null)}
        title={t('error_warning')}
        buttonText={t('nd_ok')}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topSpacer} />
          <View style={styles.form}>

            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <FileText size={18} color="#a8a8a8" />
                <Text style={styles.label}>{t('nd_title')}</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder={t('nd_title_placeholder')}
                placeholderTextColor="#666"
                value={title}
                onChangeText={(v) => { setTitle(v); setErrorMessage(null); }}
                maxLength={100}
                testID="title-input"
              />
              <Text style={styles.charCount}>{title.length}/100</Text>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Hash size={18} color="#a8a8a8" />
                <Text style={styles.label}>{t('nd_category')}</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.categoryScroll}
              >
                {(locale === 'tr' ? DREAM_CATEGORIES_TR : DREAM_CATEGORIES_EN).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      category === cat && styles.categoryChipActive,
                    ]}
                    onPress={() => { setCategory(cat); setErrorMessage(null); }}
                    testID={`category-${cat}`}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        category === cat && styles.categoryTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Sparkles size={18} color="#a8a8a8" />
                <Text style={styles.label}>{t('nd_content')}</Text>
              </View>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder={t('nd_content_placeholder')}
                placeholderTextColor="#666"
                value={content}
                onChangeText={(v) => { setContent(v); setErrorMessage(null); }}
                multiline
                numberOfLines={8}
                textAlignVertical="top"
                maxLength={300}
                testID="content-input"
              />
              <View style={styles.charCountRow}>
                <Text style={[
                  styles.charCount,
                  content.length >= 280 ? styles.charCountWarn : undefined,
                  content.length >= 300 ? styles.charCountError : undefined,
                ]}>{content.length}/300</Text>
                {content.length >= 300 ? (
                  <Text style={styles.warningText} testID="content-limit-warning">{t('nd_limit_reached')}</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.privacyCard}>
              <View style={styles.privacyRow}>
                <View style={styles.privacyLabelWrap}>
                  <Globe size={18} color="#a8a8a8" />
                  <Text style={styles.label}>{t('nd_share_public')}</Text>
                </View>
                <Switch
                  value={isPublic}
                  onValueChange={setIsPublic}
                  testID="switch-public"
                />
              </View>
              <Text style={styles.privacyHelp}>{t('nd_share_public_desc')}</Text>

              <View style={[styles.privacyRow, { marginTop: 14 }]}>
                <View style={styles.privacyLabelWrap}>
                  <ShieldAlert size={18} color="#a8a8a8" />
                  <Text style={styles.label}>{t('nd_share_anonymous')}</Text>
                </View>
                <Switch
                  value={isAnonymous}
                  onValueChange={setIsAnonymous}
                  testID="switch-anonymous"
                />
              </View>
              <Text style={styles.privacyHelp}>{t('nd_share_anonymous_desc')}</Text>
            </View>

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmit}
              disabled={loading}
              testID="submit-button"
            >
              <LinearGradient
                colors={["#e94560", "#c23a5c"]}
                style={styles.gradientButton}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Sparkles size={20} color="#fff" />
                    <Text style={styles.submitText}>{t('nd_submit')}</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
    paddingTop: 20,
    alignItems: "stretch",
    justifyContent: "flex-start",
  },
  topSpacer: {
    height: 12,
  },
  header: {
    alignItems: "center",
    paddingVertical: 30,
  },
  headerText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#f5f5f5",
    marginTop: 15,
  },
  subHeader: {
    fontSize: 14,
    color: "#a8a8a8",
    marginTop: 5,
  },
  form: {
    paddingHorizontal: 20,
    width: "100%",
    maxWidth: 640,
    alignSelf: "auto",
  },
  inputGroup: {
    marginBottom: 25,
  },
  labelContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 8,
    marginBottom: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    color: "#f5f5f5",
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    padding: 15,
    color: "#f5f5f5",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  textArea: {
    minHeight: 150,
    maxHeight: 250,
  },
  charCountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
  },
  charCount: {
    color: "#666",
    fontSize: 12,
  },
  charCountWarn: {
    color: "#f0ad4e",
  },
  charCountError: {
    color: "#ff6b6b",
  },
  warningText: {
    color: "#ff6b6b",
    fontSize: 12,
    fontWeight: "600",
  },
  categoryScroll: {
    flexGrow: 0,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  categoryChipActive: {
    backgroundColor: "#e94560",
    borderColor: "#e94560",
  },
  categoryText: {
    color: "#a8a8a8",
    fontSize: 14,
  },
  categoryTextActive: {
    color: "#fff",
    fontWeight: "500",
  },
  privacyCard: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    marginBottom: 10,
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  privacyLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  privacyHelp: {
    color: "#a8a8a8",
    fontSize: 12,
    marginTop: 6,
  },
  submitButton: {
    borderRadius: 28,
    overflow: "hidden",
    marginTop: 10,
    alignSelf: "auto",
  },
  gradientButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    gap: 8,
  },
  submitText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  loadingCard: {
    backgroundColor: "#1a1a2e",
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
    borderWidth: 1,
    borderColor: "rgba(233, 69, 96, 0.3)",
  },
  loadingText: {
    color: "#f5f5f5",
    fontSize: 18,
    fontWeight: "600",
    marginTop: 20,
    textAlign: "center",
  },
  loadingSubText: {
    color: "#a8a8a8",
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
});