import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert } from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useLocale } from "@/providers/LocaleProvider";
import DreamCard from "@/components/DreamCard";
import { useNavigation } from "@react-navigation/native";
import { FIREBASE_CONFIG } from "@/constants/firebase";
import type { Dream } from "@/types/dream";
import { SafeAreaView } from "react-native-safe-area-context";
import { User, Filter, SortAsc } from "lucide-react-native";
import { localizeCategory } from "@/constants/categories";

export default function PublicDreamsScreen() {
  const { t, locale } = useLocale();
  const [items, setItems] = useState<Dream[]>([]);
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<"newest" | "mostCommented">("newest");

  const fetchPublic = useCallback(async () => {
    try {
      const base = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;
      const url = `${base}:runQuery?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
      const body = {
        structuredQuery: {
          from: [{ collectionId: "dreams" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "isPublic" },
              op: "EQUAL",
              value: { booleanValue: true },
            },
          },
          limit: 50,
        },
      } as const;
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) {
        const txt = await res.text();
        console.log("public dreams query failed", res.status, txt);
        setItems([]);
        Alert.alert(t('error'), t('public_load_failed'));
        return;
      }
      const rows = (await res.json()) as Array<{ document?: { name?: string; fields?: Record<string, { stringValue?: string; integerValue?: string; booleanValue?: boolean; arrayValue?: { values?: { stringValue?: string }[] } }> } }>;
      const mapped: Dream[] = rows.filter(r => !!r.document).map(r => {
        const d = r.document!;
        const f = d.fields ?? {};
        const id = (d.name ?? "").split("/").pop() ?? Math.random().toString(36);
        const symbols = (f.symbols?.arrayValue?.values ?? []).map(v => v.stringValue ?? "");
        const emotions = (f.emotions?.arrayValue?.values ?? []).map(v => v.stringValue ?? "");
        const commentsCountRaw = (f.commentsCount?.integerValue ?? f.commentsCount?.stringValue) ?? "0";
        const commentsCount = Number.parseInt(String(commentsCountRaw), 10) || 0;
        return {
          id,
          title: f.title?.stringValue ?? "",
          content: f.content?.stringValue ?? "",
          category: f.category?.stringValue ?? "Diğer",
          createdAt: f.createdAt?.stringValue ?? new Date().toISOString(),
          interpretation: f.interpretation?.stringValue ?? undefined,
          symbols,
          emotions,
          userId: f.userId?.stringValue ?? undefined,
          active: (f.active?.booleanValue ?? undefined) ?? (f.active?.stringValue ? f.active.stringValue === "true" : true),
          isPublic: (f.isPublic?.booleanValue ?? true),
          isAnonymous: (f.isAnonymous?.booleanValue ?? undefined) ?? (f.isAnonymous?.stringValue ? f.isAnonymous.stringValue === "true" : true),
          authorUsername: (f.authorUsername?.stringValue?.trim() || undefined),
          authorAvatarUrl: f.authorAvatarUrl?.stringValue ?? undefined,
          commentsCount,
        };
      });

      const missingUserIds = Array.from(new Set(mapped
        .filter(m => m.isPublic && !m.isAnonymous && (!m.authorUsername || m.authorUsername.length === 0) && m.userId)
        .map(m => m.userId as string)));

      console.log('[Public] mapped', mapped.length, 'missingUserIds', missingUserIds);

      if (missingUserIds.length > 0) {
        const enriched = await Promise.all(missingUserIds.map(async (uid) => {
          try {
            const profileUrl = `${base}/profiles/${encodeURIComponent(uid)}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
            const pr = await fetch(profileUrl, { method: 'GET' });
            if (!pr.ok) {
              const tt = await pr.text();
              console.log('[Public] profile fetch failed', uid, pr.status, tt);
              return { uid, username: undefined as string | undefined, avatar: undefined as string | undefined };
            }
            const prof = (await pr.json()) as { fields?: Record<string, { stringValue?: string }> };
            const pf = prof.fields ?? {};
            const username = pf.username?.stringValue?.trim() || pf.name?.stringValue?.trim() || undefined;
            const avatar = pf.avatarUrl?.stringValue ?? undefined;
            return { uid, username, avatar };
          } catch (e) {
            console.log('[Public] profile fetch error', uid, e);
            return { uid, username: undefined as string | undefined, avatar: undefined as string | undefined };
          }
        }));

        const enrichedMap = new Map<string, { username?: string; avatar?: string }>(enriched.map(e => [e.uid, { username: e.username, avatar: e.avatar }]));
        const finalItems = mapped.map(m => {
          if (m.isPublic && !m.isAnonymous && (!m.authorUsername || m.authorUsername.length === 0) && m.userId) {
            const info = enrichedMap.get(m.userId);
            return { ...m, authorUsername: info?.username ?? m.authorUsername, authorAvatarUrl: info?.avatar ?? m.authorAvatarUrl };
          }
          return m;
        });
        setItems(finalItems);
      } else {
        setItems(mapped);
      }
    } catch (e) {
      console.log("fetchPublic error", e);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchPublic();
  }, [fetchPublic]);

  const categories = useMemo(() => Array.from(new Set(items.map(i => i.category).filter(Boolean))), [items]);

  const header = useMemo(() => (
    <View style={styles.header}>
      <Text style={styles.title}>{t('public_title')}</Text>
      <View style={styles.controlsRow}>
        <View style={styles.sortRow}>
          <TouchableOpacity
            style={[styles.sortChip, sort === 'newest' && styles.sortChipActive]}
            onPress={() => setSort('newest')}
            testID="sort-newest"
          >
            <SortAsc size={14} color={sort === 'newest' ? '#fff' : '#a8a8a8'} />
            <Text style={[styles.sortText, sort === 'newest' && styles.sortTextActive]}>
              {t('public_sort_newest')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortChip, sort === 'mostCommented' && styles.sortChipActive]}
            onPress={() => setSort('mostCommented')}
            testID="sort-most"
          >
            <Filter size={14} color={sort === 'mostCommented' ? '#fff' : '#a8a8a8'} />
            <Text style={[styles.sortText, sort === 'mostCommented' && styles.sortTextActive]}>
              {t('public_sort_mostCommented')}
            </Text>
          </TouchableOpacity>
        </View>
        {categories.length > 0 ? (
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={[styles.filterChip, !selectedCategory && styles.filterChipActive]}
              onPress={() => setSelectedCategory(null)}
              testID="filter-all"
            >
              <Text style={[styles.filterText, !selectedCategory && styles.filterTextActive]}>{t('history_filter_all')}</Text>
            </TouchableOpacity>
            {categories.map(cat => (
              <TouchableOpacity
                key={cat}
                style={[styles.filterChip, selectedCategory === cat && styles.filterChipActive]}
                onPress={() => setSelectedCategory(cat)}
                testID={`filter-${cat}`}
              >
                <Text style={[styles.filterText, selectedCategory === cat && styles.filterTextActive]}>
                  {localizeCategory(cat, locale)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  ), [t, sort, selectedCategory, categories]);

  const visibleItems = useMemo(() => {
    let arr = items;
    if (selectedCategory) arr = arr.filter(i => i.category === selectedCategory);
    if (sort === 'mostCommented') {
      arr = [...arr].sort((a, b) => (b.commentsCount ?? 0) - (a.commentsCount ?? 0));
    } else {
      arr = [...arr].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return arr;
  }, [items, selectedCategory, sort]);

  return (
    <LinearGradient colors={["#1a1a2e", "#16213e"]} style={styles.container}>
      <SafeAreaView edges={["top"]}>
        <FlatList
          data={visibleItems}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View>
              <DreamCard
                dream={item}
                onPress={() => navigation.navigate("DreamDetail", { id: item.id })}
              />
              {item.isPublic ? (
                <View style={styles.authorRow}>
                  {item.isAnonymous ? null : (
                    <View style={styles.avatar}>
                      {item.authorAvatarUrl ? (
                        <Image source={{ uri: item.authorAvatarUrl }} style={styles.avatarImg} resizeMode="cover" />
                      ) : (
                        <User size={14} color="#ccc" />
                      )}
                    </View>
                  )}
                  <Text style={styles.author}>
                    {item.isAnonymous ? t('public_anonymous_user') : (item.authorUsername ?? '')}
                  </Text>
                </View>
              ) : null}
            </View>
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={(
            <View style={styles.empty}>
              <Text style={styles.emptyText}>😴</Text>
              <Text style={styles.emptySub}>{loading ? ' ' : t('empty_noDreams')}</Text>
            </View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          testID="public-dreams-list"
          onRefresh={fetchPublic}
          refreshing={loading}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingBottom: 24, paddingHorizontal: 20 },
  header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  title: { color: "#f5f5f5", fontSize: 22, fontWeight: "700" },
  controlsRow: { marginTop: 10 },
  sortRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  sortChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  sortChipActive: { backgroundColor: '#e94560', borderColor: '#e94560' },
  sortText: { color: '#a8a8a8', fontSize: 12 },
  sortTextActive: { color: '#fff', fontWeight: '600' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  filterChipActive: { backgroundColor: '#e94560', borderColor: '#e94560' },
  filterText: { color: '#a8a8a8', fontSize: 12 },
  filterTextActive: { color: '#fff', fontWeight: '600' },
  authorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, marginTop: -8, marginBottom: 12 },
  avatar: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 20, height: 20, borderRadius: 10 },
  author: { color: "#666", fontSize: 12 },
  empty: { alignItems: "center", paddingTop: 60 },
  emptyText: { fontSize: 40, color: "#666" },
  emptySub: { color: "#a8a8a8", marginTop: 8 },
});
