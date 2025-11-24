import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

interface User {
  id: string;
  emp_id: string;
  role: "admin" | "user";
  full_name: string | null;
}

interface AuthContextType {
  user: User | null;
  login: (emp_id: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  signup: (emp_id: string, pin: string, password: string) => Promise<{ success: boolean; error?: string }>;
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

  const login = async (emp_id: string, pin: string) => {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*, user_roles(role)")
        .eq("emp_id", emp_id)
        .eq("pin", pin)
        .single();

      if (error || !data) {
        return { success: false, error: "Invalid employee ID or PIN" };
      }

      // Check if user has completed signup (has password)
      if (!data.password) {
        return { success: false, error: "Please complete signup first" };
      }

      const userData: User = {
        id: data.id,
        emp_id: data.emp_id,
        role: data.user_roles?.[0]?.role || "user",
        full_name: data.full_name,
      };

      setUser(userData);
      localStorage.setItem("projectflow_user", JSON.stringify(userData));
      return { success: true };
    } catch (error) {
      return { success: false, error: "Login failed" };
    }
  };

  const signup = async (emp_id: string, pin: string, password: string) => {
    try {
      // Check if emp_id exists in database
      const { data: existingUser, error: checkError } = await supabase
        .from("users")
        .select("*")
        .eq("emp_id", emp_id)
        .single();

      if (checkError || !existingUser) {
        return { success: false, error: "Employee ID not found in database" };
      }

      // Check if already has password (already signed up)
      if (existingUser.password) {
        return { success: false, error: "This employee ID is already registered. Please login." };
      }

      // Update user with PIN and password
      const { error: updateError } = await supabase
        .from("users")
        .update({ 
          pin: pin,
          password: password,
          password_changed_at: new Date().toISOString()
        })
        .eq("id", existingUser.id);

      if (updateError) {
        return { success: false, error: "Signup failed" };
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: "Signup failed" };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("projectflow_user");
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, isLoading }}>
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
