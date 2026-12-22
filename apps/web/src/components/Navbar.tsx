"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, Store, Shield, Headphones, Sparkles } from "lucide-react";
import { useCart } from "./CartContext";

export function Navbar() {
  const { totalItems } = useCart();
  const pathname = usePathname();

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
          {navLink("/dashboard/vendor", "Vendedor", Store)}
          {navLink("/dashboard/admin", "Admin", Shield)}
          {navLink("/dashboard/support", "Soporte", Headphones)}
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
