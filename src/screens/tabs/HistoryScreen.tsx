import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { Search, Moon, Calendar, Hash } from "lucide-react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useDreams } from "@/providers/DreamProvider";
import { useLocale } from "@/providers/LocaleProvider";
import { localizeCategory } from "@/constants/categories";

interface DreamItemProps {
  dream: {
    id: string;
    title: string;
    content: string;
    category: string;
    createdAt: string;
    interpretation?: string;
  };
  onPress: () => void;
  locale: string;
  t: (key: any, params?: Record<string, any>) => string;
}

function DreamItem({ dream, onPress, locale, t }: DreamItemProps) {
  const truncateText = (text: string, maxLength: number) => {
    if (!text || typeof text !== "string") return "";
    if (maxLength <= 0) return "";
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  return (
    <View style={styles.cardWrapper}>
      <TouchableOpacity
        style={styles.dreamCard}
        onPress={onPress}
        activeOpacity={0.8}
        testID={`dream-card-${dream.id}`}
      >
        <View style={styles.cardInner}>
          <Text style={styles.title}>{dream.title}</Text>
          <Text style={styles.content}>{truncateText(dream.content, 100)}</Text>

          <View style={styles.meta}>
            <View style={styles.metaItem}>
              <Calendar size={14} color="#666" />
              <Text style={styles.metaText}>
                {new Date(dream.createdAt).toLocaleDateString(
                  locale === "tr" ? "tr-TR" : "en-US"
                )}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Hash size={14} color="#666" />
              <Text style={styles.metaText}>
                {localizeCategory(dream.category as any, locale as any)}
              </Text>
            </View>
          </View>

          {dream.interpretation && (
            <View style={styles.interpretationBadge}>
              <Text style={styles.interpretationText}>{t("interpreted")}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
}

export default function HistoryScreen() {
  const { dreams, refreshDreams } = useDreams();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const { t, locale } = useLocale();
  const navigation = useNavigation<any>();

  useEffect(() => {
    console.log('[HistoryScreen] dreams from context (raw):', JSON.stringify(dreams, null, 2));
  }, [dreams]);

  useFocusEffect(
    useCallback(() => {
      console.log('[HistoryScreen] onFocus -> refreshing dreams');
      refreshDreams().catch((err) => console.log('[HistoryScreen] refresh on focus failed', err));
    }, [refreshDreams])
  );

  const categories = useMemo(
    () => Array.from(new Set(dreams.map((d) => d.category))),
    [dreams]
  );

  const filteredDreams = useMemo(
    () =>
      dreams.filter((dream) => {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          dream.title.toLowerCase().includes(q) ||
          dream.content.toLowerCase().includes(q);
        const matchesCategory = !selectedCategory || dream.category === selectedCategory;
        return matchesSearch && matchesCategory;
      }),
    [dreams, searchQuery, selectedCategory]
  );

  useEffect(() => {
    console.log('[HistoryScreen] filtered dreams:', JSON.stringify(filteredDreams, null, 2));
  }, [filteredDreams]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshDreams();
    } finally {
      setRefreshing(false);
    }
  }, [refreshDreams]);

  const renderDream = ({ item }: { item: typeof dreams[0] }) => (
    <DreamItem
      key={item.id}
      dream={item}
      onPress={() => navigation.navigate("DreamDetail", { id: item.id })}
      locale={locale}
      t={t}
    />
  );

  const ListHeader = () => (
    <View style={styles.header}>
      <View style={styles.searchContainer}>
        <Search size={20} color="#a8a8a8" />
        <TextInput
          style={styles.searchInput}
          placeholder={t("history_search_placeholder")}
          placeholderTextColor="#666"
          value={searchQuery}
          onChangeText={setSearchQuery}
          testID="search-input"
        />
      </View>

      {categories.length > 0 && (
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterChip, !selectedCategory && styles.filterChipActive]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text
              style={[styles.filterText, !selectedCategory && styles.filterTextActive]}
            >
              {t("history_filter_all")}
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => {
            if (!cat || typeof cat !== "string") return null;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.filterChip,
                  selectedCategory === cat && styles.filterChipActive,
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text
                  style={[
                    styles.filterText,
                    selectedCategory === cat && styles.filterTextActive,
                  ]}
                >
                  {localizeCategory(cat as any, locale as any)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Text style={styles.resultCount}>
        {t("history_result_count", { count: filteredDreams.length })}
      </Text>
    </View>
  );

  const ListEmpty = () => (
    <View style={styles.emptyState}>
      <Moon size={64} color="#666" />
      <Text style={styles.emptyText}>
        {searchQuery || selectedCategory ? t("empty_noMatch") : t("empty_noDreams")}
      </Text>
      {!searchQuery && !selectedCategory && (
        <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate("NewDream")}>
          <Text style={styles.addButtonText}>{t("add_first_dream")}</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <LinearGradient colors={["#1a1a2e", "#16213e"]} style={styles.container}>
      <FlatList
        style={styles.list}
        data={filteredDreams}
        renderItem={renderDream}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeader}
        ListHeaderComponentStyle={styles.listHeaderStyle}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={true}
        onRefresh={onRefresh}
        refreshing={refreshing}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEnabled={true}
        testID="history-list"
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 120,
    paddingTop: 4,
  },
  listHeaderStyle: {
    marginBottom: 8,
  },
  header: {
    padding: 20,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 48,
    marginBottom: 15,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: "#f5f5f5",
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 15,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  filterChipActive: {
    backgroundColor: "#e94560",
    borderColor: "#e94560",
  },
  filterText: {
    color: "#a8a8a8",
    fontSize: 13,
  },
  filterTextActive: {
    color: "#fff",
    fontWeight: "500",
  },
  resultCount: {
    color: "#a8a8a8",
    fontSize: 14,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    color: "#a8a8a8",
    fontSize: 16,
    marginTop: 20,
    textAlign: "center",
  },
  addButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "#e94560",
    borderRadius: 24,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  cardWrapper: {
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 16,
    overflow: "hidden",
  },
  dreamCard: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  cardInner: {
    padding: 16,
    position: "relative",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#f5f5f5",
    marginBottom: 8,
  },
  content: {
    fontSize: 14,
    color: "#a8a8a8",
    lineHeight: 20,
    marginBottom: 12,
  },
  meta: {
    flexDirection: "row",
    gap: 16,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: "#666",
  },
  interpretationBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    backgroundColor: "rgba(233, 69, 96, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  interpretationText: {
    fontSize: 10,
    color: "#e94560",
    fontWeight: "600",
  },
});