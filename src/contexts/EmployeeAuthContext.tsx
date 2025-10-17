"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import type {
  Employee,
  EmployeePermissions,
  EmployeeSession,
} from "@/types/employee";
import { useRouter } from "next/navigation";
import { logger } from '@/lib/logger';

interface EmployeeAuthContextValue {
  employee: Employee | null;
  permissions: EmployeePermissions | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  hasPermission: (
    module: keyof Pick<
      EmployeePermissions,
      | "calendar_access"
      | "client_database_access"
      | "equipment_database_access"
      | "supplier_database_access"
      | "employee_management_access"
      | "financial_dashboard_access"
      | "unpaid_balance_access"
      | "service_areas_access"
      | "audit_log_access"
    >,
    requiredLevel?: "read" | "write" | "admin"
  ) => boolean;
}

const EmployeeAuthContext = createContext<
  EmployeeAuthContextValue | undefined
>(undefined);

export function EmployeeAuthProvider({ children }: { children: ReactNode }) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [permissions, setPermissions] = useState<EmployeePermissions | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session");

      if (response.ok) {
        const data = await response.json();
        setEmployee(data.employee);
        setPermissions(data.permissions);

        // Cache session in localStorage (valid for 5 minutes)
        localStorage.setItem('employee_session', JSON.stringify({
          employee: data.employee,
          permissions: data.permissions,
          timestamp: Date.now()
        }));
      } else {
        setEmployee(null);
        setPermissions(null);
        localStorage.removeItem('employee_session');
      }
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Failed to refresh session');
      setEmployee(null);
      setPermissions(null);
      localStorage.removeItem('employee_session');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load session on mount
  useEffect(() => {
    // Try to load from cache first for instant auth
    const cachedSession = localStorage.getItem('employee_session');
    if (cachedSession) {
      try {
        const { employee, permissions, timestamp } = JSON.parse(cachedSession);
        // Cache valid for 5 minutes
        if (Date.now() - timestamp < 5 * 60 * 1000) {
          setEmployee(employee);
          setPermissions(permissions);
          setIsLoading(false);
        }
      } catch (e) {
        logger.error('Invalid cached session');
        localStorage.removeItem('employee_session');
      }
    }
    // Always refresh from server to ensure session is still valid
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      setEmployee(data.employee);
      setPermissions(data.permissions);

      // Cache session in localStorage
      localStorage.setItem('employee_session', JSON.stringify({
        employee: data.employee,
        permissions: data.permissions,
        timestamp: Date.now()
      }));
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Logout error');
    } finally {
      setEmployee(null);
      setPermissions(null);
      localStorage.removeItem('employee_session');
      router.push("/employee/login");
    }
  }, [router]);

  const hasPermission = useCallback(
    (
      module: Parameters<EmployeeAuthContextValue["hasPermission"]>[0],
      requiredLevel: "read" | "write" | "admin" = "read"
    ): boolean => {
      if (!permissions) return false;

      const permissionLevel = permissions[module];
      const levels = ["none", "read", "write", "admin"];
      const currentLevelIndex = levels.indexOf(permissionLevel);
      const requiredLevelIndex = levels.indexOf(requiredLevel);

      return currentLevelIndex >= requiredLevelIndex;
    },
    [permissions]
  );

  return (
    <EmployeeAuthContext.Provider
      value={{
        employee,
        permissions,
        isLoading,
        isAuthenticated: !!employee,
        login,
        logout,
        refreshSession,
        hasPermission,
      }}
    >
      {children}
    </EmployeeAuthContext.Provider>
  );
}

export function useEmployeeAuth() {
  const context = useContext(EmployeeAuthContext);
  if (!context) {
    throw new Error(
      "useEmployeeAuth must be used within EmployeeAuthProvider"
    );
  }
  return context;
}

// HOC for protecting employee routes
export function withEmployeeAuth<P extends object>(
  Component: React.ComponentType<P>
) {
  return function ProtectedComponent(props: P) {
    const { isAuthenticated, isLoading } = useEmployeeAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && !isAuthenticated) {
        router.push("/employee/login");
      }
    }, [isAuthenticated, isLoading, router]);

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      );
    }

    if (!isAuthenticated) {
      return null;
    }

    return <Component {...props} />;
  };
}
