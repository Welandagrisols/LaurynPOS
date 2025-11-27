import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    error,
  };
}

export function useRequireAuth() {
  const { user, isLoading, isAuthenticated } = useAuth();

  return {
    user,
    isLoading,
    isAuthenticated,
    hasRole: (role: string) => user?.role === role,
    hasAnyRole: (roles: string[]) => roles.includes(user?.role || ""),
  };
}

export function useIsAdmin() {
  const { user } = useAuth();
  return user?.role === "admin";
}

export function useIsCashier() {
  const { user } = useAuth();
  return user?.role === "admin" || user?.role === "cashier";
}

export function useIsKitchen() {
  const { user } = useAuth();
  return user?.role === "admin" || user?.role === "kitchen";
}

export function useCanAccessPOS() {
  const { user } = useAuth();
  return ["admin", "cashier", "waiter"].includes(user?.role || "");
}

export function useCanManageInventory() {
  const { user } = useAuth();
  return ["admin"].includes(user?.role || "");
}
