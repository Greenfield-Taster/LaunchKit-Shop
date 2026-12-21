import { useState, useCallback, useMemo } from "react";
import { AuthContext } from "./AuthContext";

const USER_STORAGE_KEY = "auth_user";
const IS_DEMO_AUTH = import.meta.env?.VITE_DEMO_AUTH !== "false";

const loadUser = () => {
  try {
    const saved = localStorage.getItem(USER_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(loadUser);
  const [pendingCode, setPendingCode] = useState(null);

  const sendCode = useCallback(async (_phone) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setPendingCode(code);
    return {
      success: true,
      expiresIn: 300,
      demoCode: IS_DEMO_AUTH ? code : undefined,
    };
  }, []);

  const login = useCallback(
    async (phone, code) => {
      if (code !== pendingCode) {
        return { success: false, error: "Невірний код підтвердження" };
      }
      const userData = {
        id: 1,
        phone,
        name: "",
        createdAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
      } catch {}
      setUser(userData);
      setPendingCode(null);
      return { success: true };
    },
    [pendingCode],
  );

  const loginWithGoogle = useCallback(async () => {
    const userData = {
      id: 2,
      name: "Google Користувач",
      email: "user@gmail.com",
      avatar: null,
      createdAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
    } catch {}
    setUser(userData);
    return { success: true };
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {}
    setUser(null);
  }, []);

  const updateUser = useCallback(
    async (userData) => {
      const updated = { ...user, ...userData };
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      setUser(updated);
      return { success: true };
    },
    [user],
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading: false,
      demoCode: IS_DEMO_AUTH ? pendingCode : null,
      sendCode,
      login,
      loginWithGoogle,
      logout,
      updateUser,
    }),
    [user, pendingCode, sendCode, login, loginWithGoogle, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
