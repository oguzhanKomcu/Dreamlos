import React, { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import createContextHook from "@nkzw/create-context-hook";
// import { mockDreams } from "@/mocks/dreams";
import { useAuth } from "@/providers/AuthProvider";
import { FIREBASE_CONFIG } from "@/constants/firebase";
import type { Dream as DreamType } from "@/types/dream";

interface DreamContextType {
  dreams: DreamType[];
  loading: boolean;
  addDream: (dream: Omit<DreamType, "id" | "createdAt">) => Promise<string>;
  deleteDream: (id: string) => Promise<void>;
  getDreamById: (id: string) => DreamType | undefined;
  refreshDreams: () => Promise<void>;
}

export const [DreamProvider, useDreams] = createContextHook<DreamContextType>(() => {
  const [dreams, setDreams] = useState<DreamType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const { user } = useAuth();

  const FIRESTORE_BASE = useMemo(
    () => `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`,
    []
  );

  useEffect(() => {
    console.log('[DreamProvider] useEffect user changed, loading dreams for user:', user?.id);
    void loadDreams();
  }, [user?.id]);

  const loadDreams = async () => {
    try {
      if (user?.id) {
        const queryUrl = `${FIRESTORE_BASE}:runQuery?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;

        const makeBody = (withOrder: boolean) => ({
          structuredQuery: {
            from: [{ collectionId: "dreams" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "userId" },
                op: "EQUAL",
                value: { stringValue: user.id },
              },
            },
            ...(withOrder
              ? {
                orderBy: [
                  { field: { fieldPath: "createdAt" }, direction: "DESCENDING" },
                ],
              }
              : {}),
          },
        } as const);

        let bodyToSend = makeBody(true);
        console.log('[DreamProvider] Running Firestore query for user (with orderBy):', user.id, JSON.stringify(bodyToSend));
        let res = await fetch(queryUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyToSend),
        });

        if (!res.ok) {
          const txt = await res.clone().text();
          console.log("[DreamProvider] dreams query failed", res.status, txt);

          try {
            const parsedAny = JSON.parse(txt) as unknown;
            const errorObj: { status?: string; message?: string } | undefined =
              Array.isArray(parsedAny)
                ? (parsedAny[0] as any)?.error
                : (parsedAny as any)?.error;

            const needsIndex = errorObj?.status === "FAILED_PRECONDITION" && (errorObj?.message ?? "").includes("requires an index");
            if (needsIndex) {
              console.log('[DreamProvider] Missing composite index. Retrying without orderBy, will sort on client.');
              bodyToSend = makeBody(false);
              console.log('[DreamProvider] Running Firestore query for user (no orderBy):', JSON.stringify(bodyToSend));
              res = await fetch(queryUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(bodyToSend),
              });
            }
          } catch {
            // ignore json parse error and fall through
          }
        }

        if (!res.ok) {
          const t = await res.text();
          console.log("[DreamProvider] dreams query ultimately failed", res.status, t);
          setDreams([]);
          await AsyncStorage.setItem("dreams", JSON.stringify([]));
          return;
        }

        type FirestoreValue = {
          stringValue?: string;
          booleanValue?: boolean;
          integerValue?: string;
          arrayValue?: { values?: { stringValue?: string }[] };
        };
        const rows = (await res.json()) as { document?: { name?: string; fields?: Record<string, FirestoreValue> } }[];
        console.log('[DreamProvider] Raw Firestore rows length:', rows?.length ?? 0);
        console.log('[DreamProvider] Raw Firestore rows sample:', JSON.stringify(rows?.slice(0, 3) ?? [], null, 2));
        const mapped: DreamType[] = rows
          .filter((r) => !!r.document)
          .map((r) => {
            const d = r.document!;
            const f = d.fields ?? {};
            const id = (d.name ?? "").split("/").pop() ?? Math.random().toString(36);
            const symbols = (f.symbols?.arrayValue?.values ?? []).map((v) => v.stringValue ?? "");
            const emotions = (f.emotions?.arrayValue?.values ?? []).map((v) => v.stringValue ?? "");

            const isPublicValue = (f.isPublic as FirestoreValue)?.stringValue === "true" || (f.isPublic as FirestoreValue)?.booleanValue === true;
            const isAnonymousValue = (f.isAnonymous as FirestoreValue)?.stringValue === "true" || (f.isAnonymous as FirestoreValue)?.booleanValue === true;
            const activeValue = (f.active as FirestoreValue)?.stringValue ? (f.active as FirestoreValue).stringValue === "true" : ((f.active as FirestoreValue)?.booleanValue ?? true);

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
              active: activeValue,
              isPublic: isPublicValue,
              isAnonymous: isAnonymousValue,
              authorUsername: f.authorUsername?.stringValue ?? undefined,
            } as DreamType;
          });

        const mappedActive = mapped.filter((d) => d.active !== false);
        const sorted = [...mappedActive].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
        console.log('[DreamProvider] Mapped dreams count:', mapped.length);
        console.log('[DreamProvider] Active dreams count:', mappedActive.length);
        console.log('[DreamProvider] Active dreams sample:', JSON.stringify(sorted.slice(0, 5), null, 2));
        setDreams(sorted);
        await AsyncStorage.setItem("dreams", JSON.stringify(sorted));
      } else {
        console.log('[DreamProvider] No user, clearing dreams');
        setDreams([]);
      }
    } catch (error) {
      console.log("[DreamProvider] Error loading dreams", error);
    } finally {
      setLoading(false);
    }
  };

  const addDream = async (dreamData: Omit<DreamType, "id" | "createdAt">) => {
    const tempId = Math.random().toString(36).slice(2);
    const base: DreamType = {
      ...dreamData,
      id: tempId,
      createdAt: new Date().toISOString(),
      interpretation: undefined,
      symbols: [],
      emotions: [],
      userId: user?.id,
      active: true,
      isPublic: (dreamData as any).isPublic ?? false,
      isAnonymous: (dreamData as any).isAnonymous ?? true,
      authorUsername: user?.name,
    };

    const optimistic = [base, ...dreams];
    setDreams(optimistic);
    await AsyncStorage.setItem("dreams", JSON.stringify(optimistic));

    try {
      if (user?.id && user.idToken) {
        const createUrl = `${FIRESTORE_BASE}/dreams?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
        const body = {
          fields: {
            userId: { stringValue: user.id },
            title: { stringValue: dreamData.title },
            content: { stringValue: dreamData.content },
            category: { stringValue: dreamData.category ?? "Diğer" },
            createdAt: { stringValue: base.createdAt },
            active: { booleanValue: true },
            isPublic: { booleanValue: base.isPublic ?? false },
            isAnonymous: { booleanValue: base.isAnonymous ?? true },
            authorUsername: { stringValue: base.authorUsername ?? "" },
            commentsCount: { integerValue: "0" },
          },
        };
        const cleanedBody = JSON.parse(JSON.stringify(body));
        console.log('[DreamProvider] Creating dream in Firebase with data:', JSON.stringify(cleanedBody, null, 2));
        const res = await fetch(createUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.idToken}`,
          },
          body: JSON.stringify(cleanedBody),
        });
        if (res.ok) {
          const json = (await res.json()) as { name?: string; fields?: Record<string, unknown> };
          console.log('[DreamProvider] Dream created successfully in Firebase:', JSON.stringify(json, null, 2));
          const newId = (json.name ?? "").split("/").pop() ?? base.id;

          const updatedLocal = optimistic.map((d) => (d.id === tempId ? { ...d, id: newId } : d));
          setDreams(updatedLocal);
          await AsyncStorage.setItem("dreams", JSON.stringify(updatedLocal));

          try {
            console.log('[DreamProvider] Dream interpretation skipped - tRPC removed');
            // tRPC interpretation disabled
            /*
            console.log('[DreamProvider] Starting dream interpretation...');
            const interp = await trpcClient.dreams.interpret.mutate({
              content: dreamData.content,
              locale: "tr",
              userName: user?.username ?? user?.name,
              userId: user?.id,
            });
            console.log('[DreamProvider] Interpretation received:', JSON.stringify(interp));

            const ok = Boolean((interp as any)?.success !== false) && typeof interp?.interpretation === 'string'&& interp.interpretation.trim().length > 0;
            if (!ok) {
              console.error('[DreamProvider] Invalid interpretation response:', JSON.stringify(interp));
              const failedUpdate = updatedLocal.map((d) =>
                d.id === newId
                  ? { ...d, interpretation: "" }
                  : d
              );
              setDreams(failedUpdate);
              await AsyncStorage.setItem("dreams", JSON.stringify(failedUpdate));
              console.log('[DreamProvider] Dream saved without interpretation - interpretation failed');
              return newId;
            }

            const patchUrl = `${FIRESTORE_BASE}/dreams/${encodeURIComponent(newId)}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}&updateMask.fieldPaths=interpretation&updateMask.fieldPaths=symbols&updateMask.fieldPaths=emotions`;
            const patchBody = {
              fields: {
                interpretation: { stringValue: interp.interpretation },
                symbols: { arrayValue: { values: (interp.symbols ?? []).map((s) => ({ stringValue: s })) } },
                emotions: { arrayValue: { values: (interp.emotions ?? []).map((s) => ({ stringValue: s })) } },
              },
            } as const;

            const patchRes = await fetch(patchUrl, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${user.idToken}`,
              },
              body: JSON.stringify(patchBody),
            });
            if (!patchRes.ok) {
              const t = await patchRes.text();
              console.error('[DreamProvider] Failed to patch dream with interpretation', patchRes.status, t);
              console.log('[DreamProvider] Dream saved without interpretation');
              return newId;
            }

            const interpretationDocUrl = `${FIRESTORE_BASE}/dreams/${encodeURIComponent(newId)}/interpretations?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
            const interpretationBody = {
              fields: {
                model: { stringValue: "gemini-1.5-flash" },
                provider: { stringValue: "google" },
                createdAt: { stringValue: new Date().toISOString() },
                locale: { stringValue: "tr" },
                interpretation: { stringValue: interp.interpretation },
                symbols: { arrayValue: { values: (interp.symbols ?? []).map((s) => ({ stringValue: s })) } },
                emotions: { arrayValue: { values: (interp.emotions ?? []).map((s) => ({ stringValue: s })) } },
              },
            } as const;

            const interRes = await fetch(interpretationDocUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${user.idToken}`,
              },
              body: JSON.stringify(interpretationBody),
            });
            if (!interRes.ok) {
              const t = await interRes.text();
              console.error('[DreamProvider] Failed to create interpretation record', interRes.status, t);
            }

            const applied = updatedLocal.map((d) =>
              d.id === newId
                ? {
                  ...d,
                  interpretation: interp.interpretation,
                  symbols: interp.symbols ?? [],
                  emotions: interp.emotions ?? [],
                }
                : d
            );
            setDreams(applied);
            await AsyncStorage.setItem("dreams", JSON.stringify(applied));
            console.log('[DreamProvider] Dream interpretation completed successfully');
            */
          } catch (e) {
            console.error('[DreamProvider] Interpretation failed:', e);
            const failedUpdate = updatedLocal.map((d) =>
              d.id === newId
                ? { ...d, interpretation: "" }
                : d
            );
            setDreams(failedUpdate);
            await AsyncStorage.setItem("dreams", JSON.stringify(failedUpdate));
            console.log('[DreamProvider] Dream saved without interpretation - exception occurred');
          }

          return newId;
        }
        const t = await res.text();
        console.log("[DreamProvider] dream create failed", res.status, t);
      }
    } catch (e) {
      console.log("[DreamProvider] addDream error", e);
      throw e;
    }

    return tempId;
  };

  const deleteDream = async (id: string) => {
    try {
      const existing = dreams.find((d) => d.id === id);
      if (!existing) return;

      const optimistic = dreams.map((d) => d.id === id ? { ...d, active: false } : d);
      setDreams(optimistic);
      await AsyncStorage.setItem("dreams", JSON.stringify(optimistic));

      if (user?.id && user.idToken) {
        const patchUrl = `${FIRESTORE_BASE}/dreams/${encodeURIComponent(id)}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
        const patchBody = {
          fields: {
            active: { booleanValue: false },
          },
        };
        const res = await fetch(patchUrl, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.idToken}`,
          },
          body: JSON.stringify(patchBody),
        });
        if (!res.ok) {
          const t = await res.text();
          console.log("[DreamProvider] dream soft delete failed", res.status, t);
          await loadDreams();
        }
      }
    } catch (e) {
      console.log("[DreamProvider] deleteDream error", e);
      await loadDreams();
    }
  };

  const getDreamById = (id: string) => {
    return dreams.find((dream) => dream.id === id);
  };

  const refreshDreams = async () => {
    console.log('[DreamProvider] Refreshing dreams...');
    await loadDreams();
  };

  return {
    dreams,
    loading,
    addDream,
    deleteDream,
    getDreamById,
    refreshDreams,
  };
});