import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  clearSession,
  getStoredUser,
  loginStaff,
  signupStaff,
  type AuthSession,
  type AuthUser,
  type Permission,
  type Role,
} from "./authClient";

interface AuthContextValue {
  user: AuthUser | null;
  signIn: (payload: { phone: string; password: string }) => Promise<AuthSession>;
  signUp: (payload: {
    name: string;
    phone: string;
    password: string;
    role: Role;
  }) => Promise<AuthSession>;
  signOut: () => void;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  const signIn = useCallback(
    async (payload: { phone: string; password: string }) => {
      const session = await loginStaff(payload);
      setUser(session.user);
      return session;
    },
    []
  );

  const signUp = useCallback(
    async (payload: {
      name: string;
      phone: string;
      password: string;
      role: Role;
    }) => {
      const session = await signupStaff(payload);
      setUser(session.user);
      return session;
    },
    []
  );

  const signOut = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const can = useCallback(
    (permission: Permission) => {
      if (!user) return false;
      return user.permissions.includes(permission);
    },
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
