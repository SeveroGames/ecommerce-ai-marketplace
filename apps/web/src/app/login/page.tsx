"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, Loader2, Store, Headphones, Shield, User } from "lucide-react";
import { useUiFeedback } from "@/components/UiFeedbackProvider";

const ROLE_CONFIG = {
  VENDOR: {
    title: "Portal de Vendedor",
    subtitle: "Inicia sesión para gestionar tu tienda y productos con IA",
    icon: Store,
    badge: "bg-indigo-50 text-indigo-700",
    button: "bg-indigo-600 hover:bg-indigo-500",
    allowRegister: true,
    defaultRedirect: "/dashboard/vendor",
  },
  SUPPORT: {
    title: "Portal de Soporte",
    subtitle: "Inicia sesión para atender órdenes y consultas de clientes",
    icon: Headphones,
    badge: "bg-emerald-50 text-emerald-700",
    button: "bg-emerald-600 hover:bg-emerald-500",
    allowRegister: true,
    defaultRedirect: "/dashboard/support",
  },
  ADMIN: {
    title: "Portal de Administrador",
    subtitle: "Acceso exclusivo para la administración global",
    icon: Shield,
    badge: "bg-slate-100 text-slate-800",
    button: "bg-slate-900 hover:bg-slate-800",
    allowRegister: false,
    defaultRedirect: "/dashboard/admin",
  },
  CUSTOMER: {
    title: "Iniciar Sesión",
    subtitle: "Ingresa con tu cuenta de cliente en NexoMarket AI",
    icon: User,
    badge: "bg-amber-50 text-amber-800",
    button: "bg-slate-900 hover:bg-slate-800",
    allowRegister: true,
    defaultRedirect: "/dashboard/customer",
  },
} as const;

type RoleKey = keyof typeof ROLE_CONFIG;

function LoginForm() {
  const { toast } = useUiFeedback();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRole = (searchParams.get("role") ?? "CUSTOMER").toUpperCase();
  const roleKey: RoleKey = rawRole in ROLE_CONFIG ? (rawRole as RoleKey) : "CUSTOMER";
  const config = ROLE_CONFIG[roleKey];
  const Icon = config.icon;
  const redirectParam = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? "No se pudo iniciar sesión.";
        setError(msg);
        toast(msg, "error");
        return;
      }

      const userRole = data.user.role as RoleKey;
      const target =
        redirectParam || ROLE_CONFIG[userRole]?.defaultRedirect || "/dashboard/customer";

      toast(`Bienvenido, ${data.user.fullName}`, "success");
      router.push(target);
      router.refresh();
    } catch {
      const msg = "Error de conexión con el servidor.";
      setError(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6 text-center">
        <div
          className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${config.badge}`}
        >
          <Icon className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {config.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{config.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Correo electrónico
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@ejemplo.com"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Contraseña
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white transition disabled:opacity-60 ${config.button}`}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          {loading ? "Verificando..." : "Entrar"}
        </button>
      </form>

      {config.allowRegister && (
        <p className="mt-6 text-center text-sm text-slate-500">
          ¿Aún no tienes cuenta de{" "}
          <span className="font-semibold text-slate-700">
            {roleKey === "VENDOR"
              ? "vendedor"
              : roleKey === "SUPPORT"
              ? "soporte"
              : "cliente"}
          </span>
          ?{" "}
          <Link
            href={`/register?role=${roleKey}`}
            className="font-semibold text-indigo-600 hover:underline"
          >
            Regístrate aquí
          </Link>
        </p>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md h-80 animate-pulse rounded-2xl bg-slate-200" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
