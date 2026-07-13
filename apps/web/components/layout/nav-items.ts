import {
  LayoutDashboard,
  Users,
  FileText,
  Briefcase,
  BarChart3,
  LogOut,
  GraduationCap,
  Trash2,
  FileCheck,
  HelpCircle,
  UserCog,
} from "lucide-react";
import type { ElementType } from "react";
import { UserRole } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: ElementType;
  roles?: UserRole[];
}

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/profesores", label: "Staff Directory", icon: Users },
  { href: "/dashboard/tramites", label: "Travel Docs", icon: FileText },
  { href: "/dashboard/contratos", label: "Contracts", icon: Briefcase },
  {
    href: "/dashboard/actas-extranjeria",
    label: "Immigration Records",
    icon: FileCheck,
  },
  { href: "/dashboard/reportes", label: "Reports", icon: BarChart3 },
  {
    href: "/dashboard/papelera",
    label: "Recycle Bin",
    icon: Trash2,
    roles: ["ADMIN", "OPERADOR"],
  },
  {
    href: "/dashboard/usuarios",
    label: "Users",
    icon: UserCog,
    roles: ["ADMIN"],
  },
  {
    href: "/dashboard/ayuda",
    label: "Help",
    icon: HelpCircle,
  },
];

export function getVisibleNavItemsForRole(role?: UserRole | null) {
  return navItems.filter((item) => !item.roles || (role && item.roles.includes(role)));
}

export { GraduationCap, LogOut };
