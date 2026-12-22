"use client";

import { useEffect, useState } from "react";
import {
  UserPlus,
  CheckCircle2,
  XCircle,
  KeyRound,
  Save,
  Clock,
  Trash2,
} from "lucide-react";
import { useUiFeedback } from "./UiFeedbackProvider";

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  role: "ADMIN" | "VENDOR" | "SUPPORT" | "CUSTOMER";
  accountStatus: "PENDING" | "APPROVED" | "REJECTED";
  vendorProfile?: { storeName: string; status: string } | null;
}

export function AdminUsersPanel() {
  const { toast, confirmAction } = useUiFeedback();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Formulario de nuevo usuario
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newRole, setNewRole] = useState<AdminUserRow["role"]>("VENDOR");

  // Cambio de contraseña por fila
  const [passwords, setPasswords] = useState<Record<string, string>>({});

  const loadUsers = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    setUsers(data.users ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: newName,
        email: newEmail,
        password: newPass,
        role: newRole,
        accountStatus: "APPROVED",
      }),
    });
    if (res.ok) {
      setNewName("");
      setNewEmail("");
      setNewPass("");
      toast("Usuario creado correctamente.", "success");
      loadUsers();
    } else {
      const data = await res.json();
      toast(data.error ?? "No se pudo crear el usuario.", "error");
    }
  };

  const handleUpdate = async (
    userId: string,
    payload: Partial<{
      role: AdminUserRow["role"];
      accountStatus: AdminUserRow["accountStatus"];
      newPassword: string;
    }>
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...payload }),
    });
    if (res.ok) {
      setPasswords((prev) => ({ ...prev, [userId]: "" }));
      toast("Usuario actualizado.", "success");
      loadUsers();
    } else {
      const data = await res.json();
      toast(data.error ?? "No se pudo actualizar el usuario.", "error");
    }
  };

  const handleDelete = async (user: AdminUserRow) => {
    const confirmed = await confirmAction({
      title: "Eliminar cuenta de usuario",
      message: `¿Seguro que deseas eliminar la cuenta de "${user.fullName}" (${user.email})? Esta acción borrará sus datos asociados y no se puede deshacer.`,
      confirmText: "Sí, eliminar",
      cancelText: "Cancelar",
      danger: true,
    });
    if (!confirmed) return;

    const res = await fetch(
      `/api/admin/users?userId=${encodeURIComponent(user.id)}`,
      {
        method: "DELETE",
      }
    );
    const data = await res.json();

    if (res.ok) {
      toast("Cuenta eliminada correctamente.", "success");
      loadUsers();
    } else {
      toast(data.error ?? "No se pudo eliminar la cuenta.", "error");
    }
  };

  const pending = users.filter(
    (u) => u.accountStatus === "PENDING" && u.role !== "CUSTOMER"
  );

  return (
    <div className="space-y-8">
      {/* Solicitudes Pendientes */}
      <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/60 px-6 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Solicitudes Pendientes ({pending.length})
            </h2>
          </div>
          <span className="text-xs font-medium text-amber-800">
            Postulantes a Vendedor y Soporte
          </span>
        </div>

        {pending.length === 0 ? (
          <p className="px-6 py-6 text-sm text-slate-500">
            No tienes solicitudes pendientes por revisar.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {pending.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div>
                  <p className="font-bold text-slate-900">{u.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {u.email} • Solicita rol:{" "}
                    <span className="font-semibold text-indigo-600">{u.role}</span>
                    {u.vendorProfile && ` • Tienda: ${u.vendorProfile.storeName}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdate(u.id, { accountStatus: "APPROVED" })}
                    className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Aprobar
                  </button>
                  <button
                    onClick={() => handleUpdate(u.id, { accountStatus: "REJECTED" })}
                    className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Crear nuevo usuario */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">Agregar Nuevo Usuario</h2>
        </div>
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-5">
          <input
            required
            placeholder="Nombre completo"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <input
            required
            type="email"
            placeholder="correo@ejemplo.com"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <input
            required
            type="password"
            minLength={6}
            placeholder="Contraseña (mín. 6)"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as AdminUserRow["role"])}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="VENDOR">Vendedor</option>
            <option value="SUPPORT">Soporte</option>
            <option value="CUSTOMER">Cliente</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Crear
          </button>
        </form>
      </section>

      {/* Gestión de Usuarios, Contraseñas y Eliminación */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Gestión de Usuarios y Contraseñas ({users.length})
          </h2>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-500">Cargando usuarios...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Nueva contraseña</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          handleUpdate(u.id, {
                            role: e.target.value as AdminUserRow["role"],
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                      >
                        <option value="CUSTOMER">CUSTOMER</option>
                        <option value="VENDOR">VENDOR</option>
                        <option value="SUPPORT">SUPPORT</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {u.role === "CUSTOMER" ? (
                        <select
                          disabled
                          value="APPROVED"
                          title="Los clientes se aprueban automáticamente"
                          className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100/60 px-2 py-1 text-xs font-semibold text-slate-400 opacity-50"
                        >
                          <option value="APPROVED">APPROVED</option>
                        </select>
                      ) : (
                        <select
                          value={u.accountStatus}
                          onChange={(e) =>
                            handleUpdate(u.id, {
                              accountStatus: e.target.value as AdminUserRow["accountStatus"],
                            })
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="APPROVED">APPROVED</option>
                          <option value="REJECTED">REJECTED</option>
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-slate-400" />
                        <input
                          type="password"
                          placeholder="Cambiar clave..."
                          value={passwords[u.id] ?? ""}
                          onChange={(e) =>
                            setPasswords((prev) => ({ ...prev, [u.id]: e.target.value }))
                          }
                          className="w-36 rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-indigo-500"
                        />
                        <button
                          disabled={!passwords[u.id] || passwords[u.id].length < 6}
                          onClick={() =>
                            handleUpdate(u.id, { newPassword: passwords[u.id] })
                          }
                          className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-40"
                        >
                          <Save className="h-3 w-3" /> Guardar
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
