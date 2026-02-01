import React, { useState, useEffect, useMemo } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import createContextHook from "@nkzw/create-context-hook";
import { FIREBASE_CONFIG, FIREBASE_ID_API_BASE, FirebaseAuthResponse, FirebaseErrorResponse } from "@/constants/firebase";

interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  idToken?: string;
  refreshToken?: string;
  birthday?: string;
  addressCountry?: string;
  addressCity?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  username?: string;
}

interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  username: string;
  birthday?: string;
  addressCountry?: string;
  addressCity?: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const STORAGE_USER_KEY = "user";

export const [AuthProvider, useAuth] = createContextHook<AuthContextType>(() => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const FIRESTORE_BASE = useMemo(() => `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`, []);

  useEffect(() => {
    void loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_USER_KEY);
      if (userData) {
        const parsed = JSON.parse(userData) as User;
        setUser(parsed);
      }
    } catch (error) {
      console.error("loadUser error", error);
    } finally {
      setLoading(false);
    }
  };

  const saveUser = async (u: User) => {
    await AsyncStorage.setItem(STORAGE_USER_KEY, JSON.stringify(u));
    setUser(u);
  };

  const ensureApiKey = () => {
    if (!FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey.startsWith("<")) {
      throw new Error("Firebase apiKey eksik. constants/firebase.ts içini doldurun.");
    }
  };

  const mapFirebaseError = (code?: string): string => {
    if (!code) return "Bir hata oluştu";
    switch (code) {
      case "EMAIL_EXISTS":
        return "Bu e-mail adresine sahip başka bir kullanıcı vardır.";
      case "OPERATION_NOT_ALLOWED":
        return "Bu işlem izinli değil. Email/Şifre sağlayıcısını Firebase'de etkinleştirin";
      case "TOO_MANY_ATTEMPTS_TRY_LATER":
        return "Çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin";
      case "WEAK_PASSWORD : Password should be at least 6 characters":
      case "WEAK_PASSWORD":
        return "Şifre en az 6 karakter olmalıdır";
      case "EMAIL_NOT_FOUND":
      case "INVALID_PASSWORD":
      case "INVALID_LOGIN_CREDENTIALS":
        return "Emailiniz ya da şifreniz hatalıdır.";
      case "USER_DISABLED":
        return "Hesap devre dışı";
      default:
        return code.replaceAll("_", " ").toLowerCase();
    }
  };

  const login = async (email: string, password: string) => {
    ensureApiKey();
    const url = `${FIREBASE_ID_API_BASE}/accounts:signInWithPassword?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password, returnSecureToken: true }),
    });
    if (!res.ok) {
      const err = (await res.json()) as FirebaseErrorResponse;
      console.log("firebase login error", err);
      const message = mapFirebaseError(err?.error?.message) ?? "Giriş başarısız";
      throw new Error(message);
    }
    const data = (await res.json()) as FirebaseAuthResponse;
    let name = data.displayName ?? email.split("@")[0];
    let username: string | undefined = undefined;

    try {
      const profileUrl = `${FIRESTORE_BASE}/profiles/${encodeURIComponent(data.localId)}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
      const pr = await fetch(profileUrl, {
        method: 'GET',
        headers: { Authorization: `Bearer ${data.idToken}` },
      });
      if (pr.ok) {
        const prof = (await pr.json()) as { fields?: Record<string, { stringValue?: string }> };
        const pf = prof.fields ?? {};
        username = pf.username?.stringValue ?? undefined;
        const nameFromProfile = pf.name?.stringValue ?? undefined;
        if (nameFromProfile && nameFromProfile.trim().length > 0) name = nameFromProfile.trim();
        console.log('[Auth] Loaded profile for login', { username, name });
      } else {
        const tt = await pr.text();
        console.log('[Auth] profile fetch failed', pr.status, tt);
      }
    } catch (e) {
      console.log('[Auth] profile fetch error', e);
    }

    const newUser: User = {
      id: data.localId,
      email: data.email,
      name,
      createdAt: new Date().toISOString(),
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      username,
    };
    await saveUser(newUser);
  };

  const register = async (payload: RegisterPayload) => {
    ensureApiKey();

    const digits = (payload.phoneNumber ?? "").replace(/\D/g, "");
    const dial = (payload.phoneCountryCode ?? "").replace(/\D/g, "");
    const phoneE164 = digits ? `+${dial}${digits}` : undefined;

    const usernameLower = (payload.username ?? "").trim().toLowerCase();
    if (!usernameLower) {
      throw new Error("Kullanıcı adı boş olamaz");
    }

    {
      const queryUrl = `${FIRESTORE_BASE}:runQuery?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
      const queryBody = {
        structuredQuery: {
          from: [{ collectionId: "profiles" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "usernameLower" },
              op: "EQUAL",
              value: { stringValue: usernameLower },
            },
          },
          limit: 1,
        },
      } as const;
      const qRes = await fetch(queryUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(queryBody),
      });
      if (!qRes.ok) {
        const t = await qRes.text();
        console.log("firestore username duplicate check failed", qRes.status, t);
        throw new Error("Kullanıcı adı kontrolü başarısız. Lütfen tekrar deneyin");
      }
      const rows = (await qRes.json()) as Array<{ document?: { name?: string } }>;
      const hasDoc = Array.isArray(rows) && rows.some((r) => !!r?.document);
      if (hasDoc) {
        throw new Error("Bu kullanıcı adı zaten alınmış");
      }
    }

    if (phoneE164) {
      const queryUrl = `${FIRESTORE_BASE}:runQuery?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
      const queryBody = {
        structuredQuery: {
          from: [{ collectionId: "profiles" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "phone" },
              op: "EQUAL",
              value: { stringValue: phoneE164 },
            },
          },
          limit: 1,
        },
      } as const;
      const qRes = await fetch(queryUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(queryBody),
      });
      if (!qRes.ok) {
        const t = await qRes.text();
        console.log("firestore phone duplicate check failed", qRes.status, t);
        throw new Error("Telefon kontrolü başarısız. Lütfen tekrar deneyin");
      }
      const rows = (await qRes.json()) as Array<{ document?: { name?: string } }>;
      const hasDoc = Array.isArray(rows) && rows.some((r) => !!r?.document);
      if (hasDoc) {
        throw new Error("Bu cep telefonu numarasına kayıtlı başka bir kullanıcı vardır");
      }
    }

    const url = `${FIREBASE_ID_API_BASE}/accounts:signUp?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: payload.email.trim(), password: payload.password, returnSecureToken: true }),
    });
    if (!res.ok) {
      const err = (await res.json()) as FirebaseErrorResponse;
      console.log("firebase register error", err);
      const message = mapFirebaseError(err?.error?.message) ?? "Kayıt başarısız";
      throw new Error(message);
    }
    const data = (await res.json()) as FirebaseAuthResponse;

    try {
      const updateRes = await fetch(`${FIREBASE_ID_API_BASE}/accounts:update?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}` , {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: data.idToken, displayName: payload.name, returnSecureToken: false }),
      });
      if (!updateRes.ok) {
        const updateErr = (await updateRes.json()) as FirebaseErrorResponse;
        console.log("firebase update profile error", updateErr);
      }
    } catch (e) {
      console.log("displayName update failed", e);
    }

    try {
      const profileUrl = `${FIRESTORE_BASE}/profiles/${encodeURIComponent(data.localId)}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
      const body = {
        fields: {
          uid: { stringValue: data.localId },
          email: { stringValue: data.email },
          name: { stringValue: payload.name },
          username: { stringValue: payload.username },
          usernameLower: { stringValue: usernameLower },
          phone: phoneE164 ? { stringValue: phoneE164 } : undefined,
          birthday: payload.birthday ? { stringValue: payload.birthday } : undefined,
          addressCountry: payload.addressCountry ? { stringValue: payload.addressCountry } : undefined,
          addressCity: payload.addressCity ? { stringValue: payload.addressCity } : undefined,
          createdAt: { timestampValue: new Date().toISOString() },
        },
      } as const;
      const cleaned = JSON.parse(JSON.stringify(body));
      const profRes = await fetch(profileUrl, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.idToken}`,
        },
        body: JSON.stringify(cleaned),
      });
      if (!profRes.ok) {
        const t = await profRes.text();
        console.log("firestore profile write failed", profRes.status, t);
      }
    } catch (e) {
      console.log("profile save error", e);
    }

    const newUser: User = {
      id: data.localId,
      email: data.email,
      name: payload.name,
      createdAt: new Date().toISOString(),
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      birthday: payload.birthday,
      addressCountry: payload.addressCountry,
      addressCity: payload.addressCity,
      phoneCountryCode: payload.phoneCountryCode,
      phoneNumber: payload.phoneNumber,
      username: payload.username,
    };
    await saveUser(newUser);
  };

  const loginWithGoogle = async () => {
    throw new Error("Google ile giriş devre dışı");
  };

  const logout = async () => {
    await AsyncStorage.removeItem(STORAGE_USER_KEY);
    setUser(null);
  };

  return {
    user,
    loading,
    login,
    loginWithGoogle,
    register,
    logout,
  };
});
