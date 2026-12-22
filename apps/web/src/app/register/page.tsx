"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus, Loader2, Store, Headphones, User } from "lucide-react";

type RegisterRole = "CUSTOMER" | "VENDOR" | "SUPPORT";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramRole = (searchParams.get("role") ?? "CUSTOMER").toUpperCase();
  const initialRole: RegisterRole =
    paramRole === "VENDOR" || paramRole === "SUPPORT" ? paramRole : "CUSTOMER";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RegisterRole>(initialRole);
  const [storeName, setStoreName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
          ...(role === "VENDOR" && storeName ? { storeName } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo crear la cuenta.");
        return;
      }

      const target =
        role === "VENDOR"
          ? "/dashboard/vendor"
          : role === "SUPPORT"
          ? "/dashboard/support"
          : "/";

      router.push(target);
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const Icon =
    role === "VENDOR" ? Store : role === "SUPPORT" ? Headphones : User;

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6 text-center">
        <div
          className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${
            role === "VENDOR"
              ? "bg-indigo-50 text-indigo-700"
              : role === "SUPPORT"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-800"
          }`}
        >
          <Icon className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Registro de{" "}
          {role === "VENDOR"
            ? "Vendedor"
            : role === "SUPPORT"
            ? "Soporte"
            : "Cliente"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Crea tu cuenta en NexoMarket AI
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Nombre completo
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Tu nombre"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          />
        </div>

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
            Contraseña (mín. 6 caracteres)
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Tipo de cuenta
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as RegisterRole)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          >
            <option value="CUSTOMER">Cliente (Comprar)</option>
            <option value="VENDOR">Vendedor (Vender productos)</option>
            <option value="SUPPORT">Soporte (Solo lectura)</option>
          </select>
        </div>

        {role === "VENDOR" && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nombre de tu tienda
            </label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Ej: TechGear Studio"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
            />
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white transition disabled:opacity-60 ${
            role === "VENDOR"
              ? "bg-indigo-600 hover:bg-indigo-500"
              : role === "SUPPORT"
              ? "bg-emerald-600 hover:bg-emerald-500"
              : "bg-slate-900 hover:bg-slate-800"
          }`}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {loading ? "Creando cuenta..." : "Registrarme"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        ¿Ya tienes cuenta?{" "}
        <Link
          href={`/login?role=${role}`}
          className="font-semibold text-indigo-600 hover:underline"
        >
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md h-96 animate-pulse rounded-2xl bg-slate-200" />
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
