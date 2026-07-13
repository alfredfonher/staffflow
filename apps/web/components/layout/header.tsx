"use client";

import { usePathname } from "next/navigation";

const breadcrumbMap: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/profesores": "Staff Directory",
  "/dashboard/tramites": "Trámites",
  "/dashboard/contratos": "Contratos",
  "/dashboard/reportes": "Reportes",
};

export function Header() {
  const pathname = usePathname();
  const title = breadcrumbMap[pathname] || "StaffFlow";

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between px-8">
      <div>
        <nav className="text-sm text-slate-500 mb-1">
          <span>Inicio</span>
          <span className="mx-2">/</span>
          <span className="text-slate-800">{title}</span>
        </nav>
        <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
      </div>
    </header>
  );
}
