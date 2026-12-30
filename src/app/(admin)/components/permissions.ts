export type Role = "admin" | "member" | "guest";
export type Permission = 'view:dashboard' | 'edit:settings' | 'manage:users';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: ['view:dashboard', 'edit:settings', 'manage:users'],
  member: [],
  guest: []
};

export const ROUTE_PERMISSIONS: Record<string, Permission[]> = {
  '/admin': ['view:dashboard'],
  '/admin/settings': ['edit:settings'],
  '/admin/users': ['manage:users'],
};
