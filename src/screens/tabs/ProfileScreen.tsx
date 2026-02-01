import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import {
  User,
  Calendar,
  Moon,
  LogOut,
  Shield,
  Bell,
  HelpCircle,
  ChevronRight,
  Settings,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "@/providers/AuthProvider";
import { useDreams } from "@/providers/DreamProvider";
import { useLocale } from "@/providers/LocaleProvider";
import type { SupportedLocale } from "@/constants/i18n";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { dreams } = useDreams();
  const { t, locale, setLocale } = useLocale();
  const navigation = useNavigation<any>();

  const handleLogout = () => {
    if (Platform.OS === "web") {
      void (async () => {
        try {
          await logout();
          navigation.reset({ index: 0, routes: [{ name: 'Auth', params: { screen: 'Login' } }] });
        } catch (e) {
          Alert.alert(t('error'), "Çıkış yapılamadı. Lütfen tekrar deneyin.");
        }
      })();
      return;
    }

    Alert.alert(
      t('profile_logout_confirm_title'),
      t('profile_logout_confirm_message'),
      [
        { text: t('profile_logout_cancel'), style: "cancel" },
        {
          text: t('profile_logout'),
          style: "destructive",
          onPress: async () => {
            try {
              await logout();
              navigation.reset({ index: 0, routes: [{ name: 'Auth', params: { screen: 'Login' } }] });
            } catch (e) {
              Alert.alert(t('error'), "Çıkış yapılamadı. Lütfen tekrar deneyin.");
            }
          },
        },
      ]
    );
  };

  const onChangeLanguage = () => {
    const next: SupportedLocale = locale === 'tr' ? 'en' : 'tr';
    Alert.alert(t('profile_language'), `${locale.toUpperCase()} → ${next.toUpperCase()}`, [
      { text: 'OK', onPress: async () => { await setLocale(next); Alert.alert(t('profile_language_updated')); } },
      { text: t('profile_logout_cancel'), style: 'cancel' },
    ]);
  };

  const menuItems = [
    {
      icon: <Settings size={20} color="#a8a8a8" />,
      title: t('profile_settings'),
      onPress: () => navigation.navigate('Settings'),
    },
    {
      icon: <Bell size={20} color="#a8a8a8" />,
      title: t('profile_notifications'),
      onPress: () => Alert.alert(t('profile_notifications'), "Soon..."),
    },
    {
      icon: <Shield size={20} color="#a8a8a8" />,
      title: t('profile_privacy'),
      onPress: () => Alert.alert(t('profile_privacy'), "Your data is safe"),
    },
    {
      icon: <HelpCircle size={20} color="#a8a8a8" />,
      title: t('profile_help'),
      onPress: () => Alert.alert(t('profile_help'), "support@dreamapp.com"),
    },
    {
      icon: <HelpCircle size={20} color="#a8a8a8" />,
      title: t('profile_language') + `: ${locale.toUpperCase()}`,
      onPress: onChangeLanguage,
    },
  ];

  return (
    <LinearGradient
      colors={["#1a1a2e", "#16213e"]}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <User size={40} color="#f5f5f5" />
          </View>
          <Text style={styles.name}>{user?.name || t('profile_user')}</Text>
          <Text style={styles.email}>{user?.email || "email@example.com"}</Text>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Moon size={24} color="#e94560" />
            <Text style={styles.statValue}>{dreams.length}</Text>
            <Text style={styles.statLabel}>{t('profile_totalDreams')}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statItem}>
            <Calendar size={24} color="#e94560" />
            <Text style={styles.statValue}>
              {user?.createdAt ?
                Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24))
                : 0}
            </Text>
            <Text style={styles.statLabel}>{t('profile_days')}</Text>
          </View>
        </View>

        <View style={styles.menuSection}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={item.onPress}
            >
              <View style={styles.menuItemLeft}>
                {item.icon}
                <Text style={styles.menuItemText}>{item.title}</Text>
              </View>
              <ChevronRight size={20} color="#666" />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          testID="logout-button"
          accessibilityRole="button"
          accessibilityLabel={t('profile_logout')}
        >
          <LogOut size={20} color="#e94560" />
          <Text style={styles.logoutText}>{t('profile_logout')}</Text>
        </TouchableOpacity>

        <Text style={styles.version}>{t('profile_version', { version: '1.0.0' })}</Text>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  profileCard: {
    alignItems: "center",
    paddingVertical: 30,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(233, 69, 96, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  name: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#f5f5f5",
    marginBottom: 5,
  },
  email: {
    fontSize: 14,
    color: "#a8a8a8",
  },
  statsCard: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#f5f5f5",
    marginTop: 10,
  },
  statLabel: {
    fontSize: 12,
    color: "#a8a8a8",
    marginTop: 5,
  },
  divider: {
    width: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginHorizontal: 20,
  },
  menuSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuItemText: {
    fontSize: 16,
    color: "#f5f5f5",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e94560",
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#e94560",
  },
  version: {
    textAlign: "center",
    color: "#666",
    fontSize: 12,
    marginTop: 20,
  },
});