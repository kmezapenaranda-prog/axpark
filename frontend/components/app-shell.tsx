"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { useAuth } from "@/components/auth-provider";
import { Menu } from "lucide-react";
import { BrandIcon } from "@/components/brand-logo";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

const NO_SIDEBAR_ROUTES = ["/login"];
const SIDEBAR_KEY = "axpark-sidebar-expanded";
/** Secciones solo para el admin del negocio (el operador no debe verlas ni escribiendo la URL). */
const BUSINESS_ADMIN_ONLY = ["/tarifas", "/reportes", "/usuarios"];

/** ¿Este rol tiene que salir de esta ruta? Devuelve a dónde mandarlo, o null si puede quedarse. */
function redirectFor(role: string, pathname: string): string | null {
  const isAdminRoute = pathname.startsWith("/admin");
  if (role === "platform_admin") return isAdminRoute ? null : "/admin";
  if (isAdminRoute) return "/";
  if (role === "operator" && BUSINESS_ADMIN_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return "/";
  return null;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading } = useAuth();
  const isLoginRoute = NO_SIDEBAR_ROUTES.includes(pathname);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Panel de escritorio desplegado o recogido; se recuerda entre visitas.
  // (El panel solo se pinta con sesión cargada, ya en el navegador: leerlo aquí no
  // desajusta la hidratación.)
  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    if (typeof window === "undefined") return false;
    try { return localStorage.getItem(SIDEBAR_KEY) === "1"; } catch { return false; }
  });
  function toggleSidebar() {
    setSidebarExpanded((v) => {
      const next = !v;
      try { localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0"); } catch { /* sin almacenamiento */ }
      return next;
    });
  }

  useEffect(() => {
    if (loading) return;
    if (!session && !isLoginRoute) {
      router.replace("/login");
      return;
    }
    if (session && isLoginRoute) {
      router.replace(session.user.role === "platform_admin" ? "/admin" : "/");
      return;
    }
    if (!session) return;
    const target = redirectFor(session.user.role, pathname);
    if (target) router.replace(target);
  }, [loading, session, isLoginRoute, pathname, router]);

  // /login se renderiza de inmediato (sin esperar la sesión) para que sea la
  // pantalla que se ve al abrir la app. Las rutas protegidas sí esperan a
  // resolver la sesión, para no dejar ver contenido antes de redirigir.
  if (isLoginRoute) {
    if (!loading && session) {
      return <main className="min-h-screen bg-page" />;
    }
    return <main className="min-h-screen">{children}</main>;
  }

  if (loading || !session) {
    return <main className="min-h-screen bg-page" />;
  }

  if (redirectFor(session.user.role, pathname)) {
    return <main className="min-h-screen bg-page" />;
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex min-h-screen">
      <Sidebar
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        expanded={sidebarExpanded}
        onToggleExpanded={toggleSidebar}
      />

      {/* Overlay móvil: cierra el drawer al tocar fuera */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            key="drawer-overlay"
            className="fixed inset-0 z-30 lg:hidden bg-black/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          />
        )}
      </AnimatePresence>

      <div
        className={`flex-1 min-w-0 min-h-screen flex flex-col transition-[margin] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          sidebarExpanded ? "lg:ml-[240px]" : "lg:ml-[76px]"
        }`}
      >
        {/* Topbar móvil con botón hamburguesa */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center gap-3 px-4 py-3 material-bar backdrop-blur-xl backdrop-saturate-150 border-b border-border-soft">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menú"
            className="p-1.5 rounded-lg cursor-pointer transition-colors duration-150 text-text-secondary"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            <BrandIcon className="w-7 h-7" />
            <span className="font-bold text-sm"><span className="text-primary">Ax</span><span className="text-text-primary">Park</span></span>
          </div>
        </header>

        <main className="flex-1 min-h-0 min-w-0">{children}</main>
      </div>
    </div>
    </MotionConfig>
  );
}
