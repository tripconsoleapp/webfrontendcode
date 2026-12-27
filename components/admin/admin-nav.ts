import {
  Banknote,
  CalendarCheck,
  History,
  Hotel,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Percent,
  ShieldCheck,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AdminPermission } from "@/lib/admin/roles";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: AdminPermission;
  /** false = module is planned but not built yet; its page says so. */
  built: boolean;
}

/** In the order of the report review's revised build order. */
export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard.view", built: true },
  { href: "/admin/verification", label: "Verification", icon: ShieldCheck, permission: "verification.view", built: true },
  { href: "/admin/destinations", label: "Destinations", icon: MapPin, permission: "destinations.manage", built: false },
  { href: "/admin/services", label: "Services", icon: Hotel, permission: "services.manage", built: true },
  { href: "/admin/pricing", label: "Pricing", icon: Percent, permission: "settings.manage", built: true },
  { href: "/admin/bookings", label: "Trips & Bookings", icon: CalendarCheck, permission: "bookings.view", built: true },
  { href: "/admin/users", label: "Users", icon: Users, permission: "users.view", built: false },
  { href: "/admin/finance", label: "Finance", icon: Banknote, permission: "finance.view", built: false },
  { href: "/admin/support", label: "Support", icon: LifeBuoy, permission: "support.manage", built: false },
  { href: "/admin/audit-log", label: "Audit Log", icon: History, permission: "audit.view", built: true },
  { href: "/admin/roles", label: "Roles & Access", icon: UserCog, permission: "dashboard.view", built: true },
];
