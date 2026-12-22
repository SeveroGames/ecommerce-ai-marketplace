import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
      <h1 className="text-xl font-bold text-amber-900">Acceso restringido</h1>
      <p className="mt-2 text-sm text-amber-700">
        Tu rol actual no tiene permisos para ver este panel.
      </p>
      <Link
        href="/login"
        className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        Cambiar de rol
      </Link>
    </div>
  );
}
