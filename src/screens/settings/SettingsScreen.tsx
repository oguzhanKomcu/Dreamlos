import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { Globe } from 'lucide-react-native';
import { useLocale } from '@/providers/LocaleProvider';

export default function SettingsScreen() {
  const { t, locale, setLocale } = useLocale();

  const changeLanguage = async (l: 'en' | 'tr') => {
    try {
      await setLocale(l);
      if (Platform.OS !== 'web') {
        Alert.alert(t('settings_saved'));
      } else {
        console.log('Language changed to', l);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to change language');
    }
  };

  return (
    <LinearGradient colors={["#1a1a2e", "#16213e"]} style={styles.container}>
      <View style={styles.card}>
        <View style={styles.row}>
          <Globe size={20} color="#a8a8a8" />
          <Text style={styles.label}>{t('settings_language')}</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => void changeLanguage('tr')}
            style={[styles.chip, locale === 'tr' && styles.chipActive]}
            testID="lang-tr"
          >
            <Text style={[styles.chipText, locale === 'tr' && styles.chipTextActive]}>{t('settings_turkish')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void changeLanguage('en')}
            style={[styles.chip, locale === 'en' && styles.chipActive]}
            testID="lang-en"
          >
            <Text style={[styles.chipText, locale === 'en' && styles.chipTextActive]}>{t('settings_english')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  card: {
    margin: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)'
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  label: { color: '#f5f5f5', fontSize: 16, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  chipActive: { backgroundColor: '#e94560', borderColor: '#e94560' },
  chipText: { color: '#a8a8a8' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
});
