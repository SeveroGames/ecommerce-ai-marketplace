"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingCart,
  Store,
  Shield,
  Headphones,
  Sparkles,
  LogIn,
  LogOut,
  UserCircle2,
  LayoutDashboard,
  User,
} from "lucide-react";
import { useCart } from "./CartContext";

interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "VENDOR" | "CUSTOMER" | "SUPPORT";
}

function getMainDashboard(role: AuthUser["role"]) {
  if (role === "ADMIN") return "/dashboard/admin";
  if (role === "VENDOR") return "/dashboard/vendor";
  if (role === "SUPPORT") return "/dashboard/support";
  if (role === "CUSTOMER") return "/dashboard/customer";
  return null;
}

export function Navbar() {
  const { totalItems } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setUser(data.user ?? null);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  };

  const navLink = (href: string, label: string, Icon: React.ElementType) => {
    const active = pathname.startsWith(href);
    return (
      <Link
        href={href}
        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          active
            ? "bg-white/15 text-amber-300"
            : "text-slate-300 hover:bg-white/10 hover:text-white"
        }`}
      >
        <Icon className="h-4 w-4" />
        <span className="hidden sm:inline">{label}</span>
      </Link>
    );
  };

  const mainDashboard = user ? getMainDashboard(user.role) : null;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-bold tracking-tight"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <span>
            <span className="text-amber-400">Nexo</span>Market
          </span>
          <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            AI
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {loaded && user ? (
            <>
              <span className="hidden rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-amber-300 md:inline">
                {user.fullName}
              </span>

              {mainDashboard &&
                navLink(mainDashboard, "Dashboard Principal", LayoutDashboard)}

              {/* Solo ADMIN puede saltar a los otros dashboards */}
              {user.role === "ADMIN" && (
                <>
                  {navLink("/dashboard/vendor", "Vendedor", Store)}
                  {navLink("/dashboard/support", "Soporte", Headphones)}
                  {navLink("/dashboard/customer", "Cliente", User)}
                </>
              )}

              {navLink("/profile", "Perfil", UserCircle2)}

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-sm font-medium text-red-300 transition hover:bg-red-500/20 hover:text-red-200"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </>
          ) : (
            <>
              {navLink("/dashboard/vendor", "Vendedor", Store)}
              {navLink("/dashboard/support", "Soporte", Headphones)}
              {navLink("/dashboard/admin", "Admin", Shield)}
              {navLink("/login", "Ingresar", LogIn)}
            </>
          )}

          <Link
            href="/cart"
            className="ml-2 flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-[0.98]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Carrito</span>
            {totalItems > 0 && (
              <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-950 px-1.5 text-xs font-bold text-white">
                {totalItems}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
