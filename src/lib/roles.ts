export type UserRole = "user" | "admin" | "super_admin";

export const INITIAL_SUPER_ADMIN_EMAIL = "fabricewilliam73@gmail.com";

export function isAdminRole(role: string | null | undefined): role is "admin" | "super_admin" {
  return role === "admin" || role === "super_admin";
}

export function isSuperAdminRole(role: string | null | undefined): role is "super_admin" {
  return role === "super_admin";
}

export function isValidUserRole(role: unknown): role is UserRole {
  return role === "user" || role === "admin" || role === "super_admin";
}
