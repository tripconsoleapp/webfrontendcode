/**
 * Admin Panel — roles and permissions.
 *
 * Follows section 4 of the Admin Panel Architecture report: six admin
 * roles, one person may hold several, and every permission is granted
 * explicitly (no role inherits another's permissions implicitly except
 * Super Admin, which holds all of them by definition).
 *
 * TODO(backend): the backend must enforce these same permissions on every
 * admin endpoint. Checks here only decide what the UI shows; they are not
 * a security boundary on their own.
 */

export type AdminRole =
  | "SUPER_ADMIN"
  | "OPERATIONS_ADMIN"
  | "CONTENT_ADMIN"
  | "PROVIDER_MANAGER"
  | "FINANCE_ADMIN"
  | "SUPPORT_ADMIN";

export type AdminPermission =
  | "dashboard.view"
  | "audit.view"
  | "verification.view"
  | "verification.decide"
  | "destinations.manage"
  | "services.manage"
  | "bookings.view"
  | "bookings.change_status"
  | "users.view"
  | "users.restrict"
  | "finance.view"
  | "finance.refund"
  | "support.manage"
  | "settings.manage"
  | "roles.assign";

export const ROLE_LABEL: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Admin",
  OPERATIONS_ADMIN: "Operations Admin",
  CONTENT_ADMIN: "Content Admin",
  PROVIDER_MANAGER: "Provider Manager",
  FINANCE_ADMIN: "Finance Admin",
  SUPPORT_ADMIN: "Support Admin",
};

export const ROLE_DESCRIPTION: Record<AdminRole, string> = {
  SUPER_ADMIN: "Full platform administration and role assignment.",
  OPERATIONS_ADMIN: "Trips, bookings and operational monitoring.",
  CONTENT_ADMIN: "Destinations and travel content.",
  PROVIDER_MANAGER: "Operator and Coordinator verification, and service listings.",
  FINANCE_ADMIN: "Payments, refunds and settlements.",
  SUPPORT_ADMIN: "Customer complaints and support tickets.",
};

export const PERMISSION_LABEL: Record<AdminPermission, string> = {
  "dashboard.view": "View dashboard",
  "audit.view": "View audit log",
  "verification.view": "View verification queue",
  "verification.decide": "Approve or reject applications",
  "destinations.manage": "Manage destinations",
  "services.manage": "Manage hotels, restaurants, activities and transport",
  "bookings.view": "View trips and bookings",
  "bookings.change_status": "Change booking status",
  "users.view": "View user accounts",
  "users.restrict": "Activate, deactivate or restrict accounts",
  "finance.view": "View payments and settlements",
  "finance.refund": "Approve refunds",
  "support.manage": "Manage support tickets",
  "settings.manage": "Manage platform settings",
  "roles.assign": "Assign admin roles",
};

export const ALL_PERMISSIONS = Object.keys(PERMISSION_LABEL) as AdminPermission[];

/** Every admin can see the dashboard and the audit log of their own
 *  actions' context; everything else is granted per role. */
const BASE: AdminPermission[] = ["dashboard.view", "audit.view"];

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS,
  OPERATIONS_ADMIN: [...BASE, "bookings.view", "bookings.change_status", "users.view", "verification.view"],
  CONTENT_ADMIN: [...BASE, "destinations.manage", "services.manage"],
  PROVIDER_MANAGER: [...BASE, "verification.view", "verification.decide", "services.manage"],
  FINANCE_ADMIN: [...BASE, "finance.view", "finance.refund", "bookings.view"],
  SUPPORT_ADMIN: [...BASE, "support.manage", "users.view", "bookings.view"],
};

export function permissionsForRoles(roles: AdminRole[]): Set<AdminPermission> {
  const set = new Set<AdminPermission>();
  for (const role of roles) for (const p of ROLE_PERMISSIONS[role]) set.add(p);
  return set;
}

export function hasPermission(roles: AdminRole[], permission: AdminPermission): boolean {
  return permissionsForRoles(roles).has(permission);
}
