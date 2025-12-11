import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

interface User {
  id: string;
  username: string;
  role: "admin" | "user";
  full_name: string | null;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in from localStorage
    const storedUser = localStorage.getItem("projectflow_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, pin: string) => {
    try {
      // Remove all whitespace from username before checking database (normalize)
      const normalizedUsername = username.replace(/\s+/g, '');
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("username", normalizedUsername)
        .eq("pin", pin)
        .single();

      if (error || !data) {
        return { success: false, error: "Invalid username or PIN" };
      }

      const userData: User = {
        id: data.id,
        username: data.username,
        role: data.role,
        full_name: data.full_name,
      };

      setUser(userData);
      localStorage.setItem("projectflow_user", JSON.stringify(userData));
      return { success: true };
    } catch (error) {
      return { success: false, error: "Login failed" };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("projectflow_user");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
