import { safeGetLocalStorage, safeSetLocalStorage, safeRemoveLocalStorage } from "../lib/safeStorage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { browserLocalPersistence, indexedDBLocalPersistence, onAuthStateChanged, setPersistence, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { ensureLeaderboardProfile } from "@/lib/leaderboard";

type AuthContextValue = { user: User | null; loading: boolean; offlineGuest: boolean; offlineGuestName: string; enterOfflineGuest: () => void; logout: () => Promise<void> };
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineGuest, setOfflineGuest] = useState(() => {
    try { return safeGetLocalStorage("neh-offline-guest") === "true"; } catch { return false; }
  });
  const [offlineGuestName, setOfflineGuestName] = useState(() => {
    try { return safeGetLocalStorage("neh-offline-guest-name") || ""; } catch { return ""; }
  });

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let disposed = false;
    void setPersistence(auth, indexedDBLocalPersistence)
      .catch(() => setPersistence(auth, browserLocalPersistence))
      .catch(() => undefined)
      .finally(() => {
        if (disposed) return;
        unsubscribe = onAuthStateChanged(auth, (nextUser) => {
          if (nextUser) {
            try { safeRemoveLocalStorage("neh-offline-guest"); } catch { /* Storage may be unavailable. */ }
            setOfflineGuest(false);
            void ensureLeaderboardProfile(nextUser).catch(() => undefined);
          }
          setUser(nextUser);
          setLoading(false);
        }, (error) => {
          // Firebase ağ erişimi yoksa uygulama sonsuza kadar giriş ekranında beklemesin.
          console.warn("[Firebase Auth] bağlantı kurulamadı; çevrimdışı öğrenci modu açıldı.", error);
          setUser(null);
          const name = offlineGuestName || `Misafir-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          setOfflineGuestName(name);
          setOfflineGuest(true);
          try {
            safeSetLocalStorage("neh-offline-guest", "true");
            safeSetLocalStorage("neh-offline-guest-name", name);
          } catch { /* Storage may be unavailable. */ }
          setLoading(false);
        });
      });
    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, []);

  const enterOfflineGuest = useCallback(() => {
    const name = offlineGuestName || `Misafir-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    try {
      safeSetLocalStorage("neh-offline-guest", "true");
      safeSetLocalStorage("neh-offline-guest-name", name);
    } catch { /* Current session can still enter guest mode. */ }
    setOfflineGuestName(name);
    setOfflineGuest(true);
  }, [offlineGuestName]);
  const logout = useCallback(async () => {
    try { safeRemoveLocalStorage("neh-offline-guest"); } catch { /* Sign-out should still proceed. */ }
    setOfflineGuest(false);
    await signOut(auth);
  }, []);
  const value = useMemo(() => ({ user, loading, offlineGuest, offlineGuestName, enterOfflineGuest, logout }), [user, loading, offlineGuest, offlineGuestName, enterOfflineGuest, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
