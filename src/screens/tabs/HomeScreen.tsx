import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { Moon, Sparkles, Calendar } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "@/providers/AuthProvider";
import { useDreams } from "@/providers/DreamProvider";
import DreamCard from "@/components/DreamCard";
import StatsCard from "@/components/StatsCard";
import { useLocale } from "@/providers/LocaleProvider";

export default function HomeScreen() {
  const { user } = useAuth();
  const { dreams, loading, refreshDreams } = useDreams();
  const [refreshing, setRefreshing] = React.useState(false);
  const { t } = useLocale();
  const navigation = useNavigation<any>();

  useEffect(() => {
    if (!user) {
      navigation.reset({ index: 0, routes: [{ name: 'Auth', params: { screen: 'Login' } }] });
    }
  }, [user]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refreshDreams();
    setRefreshing(false);
  }, [refreshDreams]);

  const recentDreams = dreams.slice(0, 3);
  const totalDreams = dreams.length;
  const thisMonthDreams = dreams.filter(dream => {
    const dreamDate = new Date(dream.createdAt);
    const now = new Date();
    return dreamDate.getMonth() === now.getMonth() &&
      dreamDate.getFullYear() === now.getFullYear();
  }).length;

  return (
    <LinearGradient
      colors={["#1a1a2e", "#16213e"]}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#e94560"
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>{t('home_greeting', { name: user?.name || t('home_defaultUser') })}</Text>
          <Text style={styles.subGreeting}>{t('home_subGreeting')}</Text>
        </View>

        <View style={styles.statsContainer}>
          <StatsCard
            icon={<Moon size={24} color="#e94560" />}
            title={t('home_totalDreams')}
            value={totalDreams.toString()}
          />
          <StatsCard
            icon={<Calendar size={24} color="#e94560" />}
            title={t('home_thisMonth')}
            value={thisMonthDreams.toString()}
          />
        </View>

        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => navigation.navigate("NewDream")}
          testID="add-dream-cta"
        >
          <LinearGradient
            colors={["#e94560", "#c23a5c"]}
            style={styles.gradientButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Sparkles size={24} color="#fff" />
            <Text style={styles.ctaText}>{t('home_addDream')}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home_recent')}</Text>
            <TouchableOpacity onPress={() => navigation.navigate("History")}>
              <Text style={styles.seeAll}>{t('home_seeAll')}</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <Text style={styles.emptyText}>{t('loading')}</Text>
          ) : recentDreams.length > 0 ? (
            recentDreams.map((dream) => (
              <DreamCard
                key={dream.id}
                dream={dream}
                onPress={() => navigation.navigate("DreamDetail", { id: dream.id })}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <Moon size={48} color="#666" />
              <Text style={styles.emptyText}>{t('empty_noDreams')}</Text>
              <Text style={styles.emptySubtext}>
                {t('empty_addFirst')}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  greeting: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#f5f5f5",
    marginBottom: 5,
  },
  subGreeting: {
    fontSize: 16,
    color: "#a8a8a8",
  },
  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 15,
    marginBottom: 20,
  },
  ctaButton: {
    marginHorizontal: 20,
    marginBottom: 30,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#e94560",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  gradientButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 10,
  },
  ctaText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  section: {
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#f5f5f5",
  },
  seeAll: {
    color: "#e94560",
    fontSize: 14,
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    color: "#a8a8a8",
    fontSize: 16,
    marginTop: 15,
  },
  emptySubtext: {
    color: "#666",
    fontSize: 14,
    marginTop: 5,
  },
});