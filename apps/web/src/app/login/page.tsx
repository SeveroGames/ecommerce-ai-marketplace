"use client";

import { useRouter } from "next/navigation";
import { Shield, Store, Headphones, User } from "lucide-react";

function createFakeJwt(role: string) {
  const header = btoa(JSON.stringify({ alg: "none", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ "cognito:groups": [role] }));
  return `${header}.${payload}.dev`;
}

export default function LoginPage() {
  const router = useRouter();

  const loginAs = (
    role: "ADMIN" | "VENDOR" | "SUPPORT" | "CUSTOMER",
    path: string
  ) => {
    const token = createFakeJwt(role);
    document.cookie = `id_token=${token}; path=/; max-age=86400; SameSite=Lax`;
    router.push(path);
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Acceso a NexoMarket AI
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Modo desarrollo: selecciona un rol para probar los dashboards
          protegidos.
        </p>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => loginAs("ADMIN", "/dashboard/admin")}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Shield className="h-4 w-4" /> Entrar como Administrador
        </button>

        <button
          onClick={() => loginAs("VENDOR", "/dashboard/vendor")}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <Store className="h-4 w-4" /> Entrar como Vendedor
        </button>

        <button
          onClick={() => loginAs("SUPPORT", "/dashboard/support")}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
        >
          <Headphones className="h-4 w-4" /> Entrar como Soporte
        </button>

        <button
          onClick={() => loginAs("CUSTOMER", "/")}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <User className="h-4 w-4" /> Entrar como Cliente
        </button>
      </div>
    </div>
  );
}
