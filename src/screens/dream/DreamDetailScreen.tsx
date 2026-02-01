import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    Pressable,
    ActivityIndicator,
    Animated,
    TextInput,
    FlatList,
} from "react-native";
import { LinearGradient } from "react-native-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Moon, Calendar, Hash, Sparkles, Trash2 } from "lucide-react-native";
import { useDreams } from "@/providers/DreamProvider";
import type { Dream as DreamType, Comment as CommentType } from "@/types/dream";
import { useLocale } from "@/providers/LocaleProvider";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/providers/AuthProvider";
import { FIREBASE_CONFIG } from "@/constants/firebase";

const InterpretingSkeleton = React.memo(function InterpretingSkeleton() {
    const { t } = useLocale();
    const pulse = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
                Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => {
            loop.stop();
        };
    }, [pulse]);

    const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

    return (
        <View style={styles.section}>
            <View style={styles.interpretationHeader}>
                <Sparkles size={20} color="#e94560" />
                <Text style={styles.sectionTitle}>{t('ai_comment_title')}</Text>
            </View>
            <View style={styles.interpretationCard}>
                <LinearGradient
                    colors={["rgba(233, 69, 96, 0.08)", "rgba(233, 69, 96, 0.03)"]}
                    style={styles.interpretationGradient}
                >
                    <View style={styles.skeletonTitleRow}>
                        <ActivityIndicator color="#e94560" />
                        <Text style={styles.interpretingText}>{t('interpreting')}</Text>
                    </View>
                    <Animated.View style={[styles.skeletonLine, { width: "95%", opacity }]} />
                    <Animated.View style={[styles.skeletonLine, { width: "90%", opacity }]} />
                    <Animated.View style={[styles.skeletonLine, { width: "92%", opacity }]} />
                    <Animated.View style={[styles.skeletonLineShort, { width: "60%", opacity }]} />
                    <Text style={styles.helperText}>{t('interpreting_helper')}</Text>
                </LinearGradient>
            </View>
        </View>
    );
});

export default function DreamDetailScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const { id } = route.params || {};

    const { getDreamById, deleteDream } = useDreams();
    const { locale, t } = useLocale();
    const { user } = useAuth();
    const [dream, setDream] = useState<DreamType | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [confirmVisible, setConfirmVisible] = useState<boolean>(false);
    const [deleting, setDeleting] = useState<boolean>(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const [comments, setComments] = useState<CommentType[]>([]);
    const [commentText, setCommentText] = useState<string>("");
    const [commentDeletingId, setCommentDeletingId] = useState<string | null>(null);
    const [localAuthorId, setLocalAuthorId] = useState<string>("");

    const makeFakePublic = useCallback((): DreamType => ({
        id: 'fake-public-1',
        title: 'Uçan Şehirde Kaybolmak',
        content:
            'Rüyamda gökyüzünde asılı duran, bulutların üzerine kurulmuş bir şehirdeydim. Sokaklar camdan yapılmış gibiydi ve her adımda altımdan bulutlar dalgalanıyordu. Birilerini arıyordum ama bulduğum her kapı başka bir yere açılıyordu. En son dev bir kum saati gördüm; kumlar yukarı doğru akıyordu.',
        category: 'Macera',
        createdAt: new Date().toISOString(),
        interpretation:
            'Kontrol duygusu ve belirsizlik arasında sıkışmış hissediyorsun. Zaman algınla ilgili kaygılar ve yeni başlangıçlara dair arzular bir arada.',
        symbols: ['Bulut', 'Kum Saati', 'Kapı'],
        emotions: ['Merak', 'Endişe', 'Hayranlık'],
        userId: undefined,
        active: true,
        isPublic: true,
        isAnonymous: true,
        authorUsername: undefined,
        authorAvatarUrl: undefined,
        commentsCount: 0,
    }), []);

    useEffect(() => {
        (async () => {
            try {
                if (id && typeof id === 'string') {
                    const foundDream = getDreamById(id);
                    if (foundDream) {
                        setDream(foundDream);
                    } else if (id === 'fake-public-1') {
                        setDream(makeFakePublic());
                    } else {
                        setDream(null);
                    }
                    const storedLocal = await AsyncStorage.getItem('comment_local_id');
                    if (storedLocal) setLocalAuthorId(storedLocal);
                    else {
                        const gen = Math.random().toString(36).slice(2);
                        await AsyncStorage.setItem('comment_local_id', gen);
                        setLocalAuthorId(gen);
                    }
                    const list = await AsyncStorage.getItem(`comments:${id}`);
                    if (list) setComments(JSON.parse(list));
                }
            } catch (e) {
                console.log('init detail error', e);
            } finally {
                setLoading(false);
            }
        })();
    }, [id, getDreamById, makeFakePublic]);

    const onDeletePress = useCallback(() => {
        setDeleteError(null);
        setConfirmVisible(true);
    }, []);

    useEffect(() => {
        navigation.setOptions({
            title: t('dreamDetail'),
            headerRight: () => (
                <TouchableOpacity
                    onPress={onDeletePress}
                    accessibilityRole="button"
                    testID="delete-dream-button"
                    style={styles.headerIconButton}
                >
                    <Trash2 color="#e94560" size={22} />
                </TouchableOpacity>
            ),
        });
    }, [navigation, t, onDeletePress]);

    const confirmDelete = useCallback(async () => {
        if (!id || typeof id !== "string") return;
        try {
            console.log("Soft deleting dream (active=false)", id);
            setDeleting(true);
            await deleteDream(id);
            setConfirmVisible(false);
            navigation.navigate("Tabs", { screen: "History" });
        } catch (e) {
            console.log("Delete failed", e);
            setDeleteError(t("unknown_error"));
        } finally {
            setDeleting(false);
        }
    }, [deleteDream, id, t, navigation]);

    const canDeleteComment = useCallback((c: CommentType) => {
        const uid = user?.id ?? localAuthorId;
        return uid ? c.authorId === uid : false;
    }, [user?.id, localAuthorId]);

    const addComment = useCallback(async () => {
        if (!id || typeof id !== 'string') return;
        const text = commentText.trim();
        if (!text) return;
        const authorId = user?.id ?? localAuthorId;
        const authorName = user?.username ?? user?.name ?? 'You';
        const tempId = Math.random().toString(36).slice(2);
        const newC: CommentType = {
            id: tempId,
            dreamId: id,
            authorId,
            authorName,
            text,
            createdAt: new Date().toISOString(),
        };
        const next = [newC, ...comments];
        setComments(next);
        setCommentText("");
        try {
            await AsyncStorage.setItem(`comments:${id}`, JSON.stringify(next));

            if (user?.idToken) {
                const base = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;
                const createUrl = `${base}/dreams/${encodeURIComponent(id)}/comments?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
                const body = {
                    fields: {
                        dreamId: { stringValue: id },
                        authorId: { stringValue: authorId },
                        authorName: { stringValue: authorName },
                        text: { stringValue: text },
                        createdAt: { stringValue: newC.createdAt },
                    },
                };
                const res = await fetch(createUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${user.idToken}`,
                    },
                    body: JSON.stringify(body),
                });
                if (res.ok) {
                    const json = (await res.json()) as { name?: string };
                    const newId = (json.name ?? "").split("/").pop() ?? tempId;
                    const updated = next.map(c => c.id === tempId ? { ...c, id: newId } : c);
                    setComments(updated);
                    await AsyncStorage.setItem(`comments:${id}`, JSON.stringify(updated));
                    console.log('comment saved to firebase', newId);
                } else {
                    const txt = await res.text();
                    console.log('comment save failed', res.status, txt);
                }
            }
        } catch (e) {
            console.log('save comments error', e);
        }
    }, [id, commentText, user?.id, user?.idToken, user?.username, user?.name, localAuthorId, comments]);

    const requestDeleteComment = useCallback((cid: string) => {
        setCommentDeletingId(cid);
    }, []);

    const confirmDeleteComment = useCallback(async () => {
        if (!id || typeof id !== 'string' || !commentDeletingId) return;
        const existing = comments.find(c => c.id === commentDeletingId);
        if (!existing) { setCommentDeletingId(null); return; }
        if (!canDeleteComment(existing)) { setCommentDeletingId(null); return; }
        const next = comments.filter(c => c.id !== commentDeletingId);
        setComments(next);
        setCommentDeletingId(null);
        try {
            await AsyncStorage.setItem(`comments:${id}`, JSON.stringify(next));

            if (user?.idToken) {
                const base = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;
                const deleteUrl = `${base}/dreams/${encodeURIComponent(id)}/comments/${encodeURIComponent(commentDeletingId)}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
                const res = await fetch(deleteUrl, {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${user.idToken}`,
                    },
                });
                if (res.ok) {
                    console.log('comment deleted from firebase', commentDeletingId);
                } else {
                    const txt = await res.text();
                    console.log('comment delete failed', res.status, txt);
                }
            }
        } catch (e) {
            console.log('delete comment persist error', e);
        }
    }, [id, commentDeletingId, comments, canDeleteComment, user?.idToken]);

    if (loading) {
        return (
            <LinearGradient
                colors={["#1a1a2e", "#16213e"]}
                style={styles.container}
            >
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#e94560" />
                </View>
            </LinearGradient>
        );
    }

    if (!dream) {
        return (
            <LinearGradient
                colors={["#1a1a2e", "#16213e"]}
                style={styles.container}
            >
                <SafeAreaView style={styles.safeArea}>
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{t('dream_not_found')}</Text>
                        <TouchableOpacity
                            style={styles.backButton}
                            onPress={() => navigation.goBack()}
                        >
                            <Text style={styles.backButtonText}>{t('go_back')}</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient
            colors={["#1a1a2e", "#16213e"]}
            style={styles.container}
        >
            <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <Moon size={48} color="#e94560" />
                        <Text style={styles.title}>{dream.title}</Text>
                    </View>

                    <View style={styles.metaContainer}>
                        <View style={styles.metaItem}>
                            <Calendar size={16} color="#a8a8a8" />
                            <Text style={styles.metaText}>
                                {new Date(dream.createdAt).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')}
                            </Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Hash size={16} color="#a8a8a8" />
                            <Text style={styles.metaText}>{dream.category}</Text>
                        </View>
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{t('dream_content')}</Text>
                        <View style={styles.contentCard}>
                            <Text style={styles.contentText}>{dream.content}</Text>
                        </View>
                    </View>

                    {dream.interpretation && dream.interpretation.length > 0 ? (
                        <View style={styles.section}>
                            <View style={styles.interpretationHeader}>
                                <Sparkles size={20} color="#e94560" />
                                <Text style={styles.sectionTitle}>{t('ai_comment_title')}</Text>
                            </View>
                            <View style={styles.interpretationCard}>
                                <LinearGradient
                                    colors={["rgba(233, 69, 96, 0.1)", "rgba(233, 69, 96, 0.05)"]}
                                    style={styles.interpretationGradient}
                                >
                                    <Text style={styles.interpretationText}>
                                        {dream.interpretation}
                                    </Text>
                                </LinearGradient>
                            </View>
                        </View>
                    ) : dream.interpretation === "" ? (
                        <View style={styles.section}>
                            <View style={styles.interpretationHeader}>
                                <Sparkles size={20} color="#e94560" />
                                <Text style={styles.sectionTitle}>{t('ai_comment_title')}</Text>
                            </View>
                            <View style={styles.interpretationCard}>
                                <LinearGradient
                                    colors={["rgba(233, 69, 96, 0.08)", "rgba(233, 69, 96, 0.03)"]}
                                    style={styles.interpretationGradient}
                                >
                                    <Text style={styles.interpretationFailedText}>
                                        {t('interpretation_failed')}
                                    </Text>
                                </LinearGradient>
                            </View>
                        </View>
                    ) : (
                        <View testID="interpreting-skeleton">
                            <InterpretingSkeleton />
                        </View>
                    )}

                    {dream.symbols && dream.symbols.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{t('symbols')}</Text>
                            <View style={styles.symbolsContainer}>
                                {dream.symbols.map((symbol: string, index: number) => (
                                    <View key={index} style={styles.symbolChip}>
                                        <Text style={styles.symbolText}>{symbol}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {dream.emotions && dream.emotions.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>{t('emotions')}</Text>
                            <View style={styles.emotionsContainer}>
                                {dream.emotions.map((emotion: string, index: number) => (
                                    <View key={index} style={styles.emotionChip}>
                                        <Text style={styles.emotionText}>{emotion}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{t('comments_title')}</Text>
                        {comments.length === 0 ? (
                            <Text style={styles.commentsEmpty} testID="comments-empty">{t('comments_empty')}</Text>
                        ) : (
                            <FlatList
                                data={comments}
                                keyExtractor={(c) => c.id}
                                renderItem={({ item }) => (
                                    <View style={styles.commentRow} testID={`comment-${item.id}`}>
                                        <View style={styles.commentBubble}>
                                            <Text style={styles.commentAuthor}>{item.authorName ?? 'User'}</Text>
                                            <Text style={styles.commentText}>{item.text}</Text>
                                            <Text style={styles.commentTime}>{new Date(item.createdAt).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}</Text>
                                        </View>
                                        {canDeleteComment(item) ? (
                                            <TouchableOpacity onPress={() => requestDeleteComment(item.id)} style={styles.commentDeleteBtn} testID={`comment-delete-${item.id}`}>
                                                <Trash2 size={16} color="#ff6b6b" />
                                            </TouchableOpacity>
                                        ) : null}
                                    </View>
                                )}
                                contentContainerStyle={{ gap: 10 }}
                            />
                        )}
                        <View style={styles.commentInputRow}>
                            <TextInput
                                value={commentText}
                                onChangeText={setCommentText}
                                placeholder={t('comments_input_placeholder')}
                                placeholderTextColor="#7f8c99"
                                style={styles.commentInput}
                                multiline
                                testID="comment-input"
                            />
                            <TouchableOpacity onPress={addComment} style={styles.commentPostBtn} testID="comment-post-btn" disabled={!commentText.trim()}>
                                <Text style={styles.commentPostText}>{t('comments_post')}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>

                <Modal
                    visible={confirmVisible}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setConfirmVisible(false)}
                >
                    <View style={styles.modalBackdrop}>
                        <View style={styles.modalCard}>
                            <View style={styles.modalIconWrap}>
                                <Trash2 color="#fff" size={20} />
                            </View>
                            <Text style={styles.modalTitle}>{t('history_delete_title')}</Text>
                            <Text style={styles.modalMessage}>{t('history_delete_message')}</Text>
                            {deleteError ? (
                                <Text style={styles.modalError} testID="delete-error-text">{deleteError}</Text>
                            ) : null}
                            <View style={styles.modalActions}>
                                <Pressable
                                    onPress={() => setConfirmVisible(false)}
                                    disabled={deleting}
                                    style={({ pressed }) => [
                                        styles.modalButton,
                                        styles.modalCancel,
                                        pressed ? styles.modalPressed : null,
                                    ]}
                                    testID="delete-cancel-button"
                                >
                                    <Text style={styles.modalCancelText}>{t('profile_logout_cancel')}</Text>
                                </Pressable>
                                <Pressable
                                    onPress={confirmDelete}
                                    disabled={deleting}
                                    style={({ pressed }) => [
                                        styles.modalButton,
                                        styles.modalDelete,
                                        pressed ? styles.modalPressed : null,
                                    ]}
                                    testID="delete-confirm-button"
                                >
                                    {deleting ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Text style={styles.modalDeleteText}>{t('common_delete')}</Text>
                                    )}
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>

                <Modal
                    visible={!!commentDeletingId}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setCommentDeletingId(null)}
                >
                    <View style={styles.modalBackdrop}>
                        <View style={styles.modalCard}>
                            <View style={styles.modalIconWrap}>
                                <Trash2 color="#fff" size={20} />
                            </View>
                            <Text style={styles.modalTitle}>{t('comments_delete_title')}</Text>
                            <Text style={styles.modalMessage}>{t('comments_delete_message')}</Text>
                            <View style={styles.modalActions}>
                                <Pressable
                                    onPress={() => setCommentDeletingId(null)}
                                    style={({ pressed }) => [styles.modalButton, styles.modalCancel, pressed ? styles.modalPressed : null]}
                                    testID="comment-delete-cancel"
                                >
                                    <Text style={styles.modalCancelText}>{t('profile_logout_cancel')}</Text>
                                </Pressable>
                                <Pressable
                                    onPress={confirmDeleteComment}
                                    style={({ pressed }) => [styles.modalButton, styles.modalDelete, pressed ? styles.modalPressed : null]}
                                    testID="comment-delete-confirm"
                                >
                                    <Text style={styles.modalDeleteText}>{t('common_delete')}</Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>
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
    scrollContent: {
        paddingBottom: 30,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    errorContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    errorText: {
        color: "#f5f5f5",
        fontSize: 18,
        marginBottom: 20,
    },
    backButton: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        backgroundColor: "#e94560",
        borderRadius: 24,
    },
    backButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
    header: {
        alignItems: "center",
        paddingVertical: 30,
    },
    headerIconButton: {
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#f5f5f5",
        marginTop: 15,
        textAlign: "center",
        paddingHorizontal: 20,
    },
    metaContainer: {
        flexDirection: "row",
        justifyContent: "center",
        gap: 20,
        marginBottom: 30,
    },
    metaItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    metaText: {
        color: "#a8a8a8",
        fontSize: 14,
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 25,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#f5f5f5",
        marginBottom: 12,
    },
    contentCard: {
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderRadius: 16,
        padding: 20,
    },
    contentText: {
        color: "#e0e0e0",
        fontSize: 16,
        lineHeight: 24,
    },
    interpretationHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: 12,
    },
    interpretationCard: {
        borderRadius: 16,
        overflow: "hidden",
    },
    interpretationGradient: {
        padding: 20,
    },
    interpretingText: {
        color: "#f5f5f5",
        fontSize: 16,
        fontWeight: "600",
        marginLeft: 10,
    },
    skeletonTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 14,
    },
    skeletonLine: {
        height: 14,
        backgroundColor: "rgba(255,255,255,0.12)",
        borderRadius: 8,
        marginBottom: 10,
    },
    skeletonLineShort: {
        height: 14,
        backgroundColor: "rgba(255,255,255,0.12)",
        borderRadius: 8,
        marginTop: 2,
        marginBottom: 10,
    },
    helperText: {
        color: "#a8a8a8",
        fontSize: 12,
        marginTop: 6,
    },
    interpretationText: {
        color: "#f5f5f5",
        fontSize: 16,
        lineHeight: 24,
    },
    interpretationFailedText: {
        color: "#ff6b6b",
        fontSize: 14,
        fontStyle: "italic",
    },
    symbolsContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    symbolChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: "rgba(233, 69, 96, 0.2)",
        borderRadius: 20,
    },
    symbolText: {
        color: "#e94560",
        fontSize: 14,
        fontWeight: "500",
    },
    emotionsContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    emotionChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: "rgba(255, 255, 255, 0.08)",
        borderRadius: 20,
    },
    emotionText: {
        color: "#a8a8a8",
        fontSize: 14,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.5)",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
    },
    modalCard: {
        width: "100%",
        maxWidth: 420,
        backgroundColor: "#0f1626",
        borderRadius: 20,
        padding: 20,
    },
    modalIconWrap: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#e94560",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 12,
    },
    modalTitle: {
        color: "#f5f5f5",
        fontSize: 18,
        fontWeight: "700",
        marginBottom: 8,
    },
    modalMessage: {
        color: "#a8a8a8",
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 14,
    },
    modalError: {
        color: "#ff6b6b",
        fontSize: 13,
        marginBottom: 10,
    },
    modalActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 10,
    },
    modalButton: {
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    modalCancel: {
        backgroundColor: "rgba(255,255,255,0.06)",
    },
    modalDelete: {
        backgroundColor: "#e94560",
    },
    modalCancelText: {
        color: "#f5f5f5",
        fontSize: 14,
        fontWeight: "600",
    },
    modalDeleteText: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "700",
    },
    modalPressed: {
        opacity: 0.8,
    },
    commentsEmpty: {
        color: '#a8a8a8',
        fontSize: 14,
    },
    commentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },
    commentBubble: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
        padding: 12,
    },
    commentAuthor: {
        color: '#e0e0e0',
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
    },
    commentText: {
        color: '#f5f5f5',
        fontSize: 14,
        lineHeight: 20,
    },
    commentTime: {
        color: '#7f8c99',
        fontSize: 11,
        marginTop: 6,
    },
    commentDeleteBtn: {
        padding: 8,
    },
    commentInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 16,
    },
    commentInput: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 12,
        padding: 12,
        color: '#f5f5f5',
        fontSize: 14,
        maxHeight: 100,
    },
    commentPostBtn: {
        backgroundColor: '#e94560',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
    },
    commentPostText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
});
