"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  User,
  MapPin,
  CreditCard,
  Landmark,
  Save,
  Loader2,
  CheckCircle2,
  ArrowLeft,
  Plus,
  Star,
  Trash2,
  Check,
} from "lucide-react";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import {
  ECUADOR_PROVINCES,
  calculateShippingCost,
  findProvinceByCity,
} from "@/lib/shipping";

type PaymentMethod = "CARD" | "BANK_TRANSFER";

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  country: string;
  province: string;
  city: string;
  address1: string;
  address2?: string | null;
  isDefault: boolean;
}

export default function ProfilePage() {
  const { toast } = useUiFeedback();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Datos básicos
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");

  // Dirección rápida sincronizada (respaldo)
  const [shippingFullName, setShippingFullName] = useState("");
  const [province, setProvince] = useState<string>("Tungurahua");
  const [city, setCity] = useState<string>("Ambato");
  const [shippingAddress1, setShippingAddress1] = useState("");
  const [shippingAddress2, setShippingAddress2] = useState("");

  // Libreta de direcciones
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addingAddress, setAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Casa");
  const [addrFullName, setAddrFullName] = useState("");
  const [addrProvince, setAddrProvince] = useState("Tungurahua");
  const [addrCity, setAddrCity] = useState("Ambato");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrLine2, setAddrLine2] = useState("");
  const [addrIsDefault, setAddrIsDefault] = useState(false);

  // Facturación
  const [billingFullName, setBillingFullName] = useState("");
  const [billingCedula, setBillingCedula] = useState("");
  const [billingCity, setBillingCity] = useState("Ambato");
  const [billingAddress1, setBillingAddress1] = useState("");

  // Método de pago sincronizado con /cart
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CARD");
  const [cardType, setCardType] = useState<"DEBIT" | "CREDIT">("CREDIT");
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumberFull, setCardNumberFull] = useState(""); // Solo en memoria, nunca se envía completo a la DB
  const [cardLast4, setCardLast4] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState(""); // Nunca se almacena
  const [editingPayment, setEditingPayment] = useState(false);

  const [bankName, setBankName] = useState("Banco Pichincha");
  const [bankAccountType, setBankAccountType] = useState<"AHORROS" | "CORRIENTE">(
    "AHORROS"
  );
  const [bankAccountFull, setBankAccountFull] = useState(""); // Solo en memoria
  const [bankAccountLast4, setBankAccountLast4] = useState("");

  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  };

  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const loadAddresses = async () => {
    try {
      const res = await fetch("/api/profile/addresses", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAddresses(data.addresses ?? []);
      }
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    let active = true;

    fetch("/api/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.profile) {
          setLoading(false);
          return;
        }
        const p = data.profile;
        setEmail(p.email ?? "");
        setFullName(p.fullName ?? "");
        setShippingFullName(p.shippingFullName ?? p.fullName ?? "");
        setAddrFullName(p.shippingFullName ?? p.fullName ?? "");

        const savedCity = p.shippingCity || "Ambato";
        setCity(savedCity);
        setProvince(findProvinceByCity(savedCity));

        setShippingAddress1(p.shippingAddress1 ?? "");
        setShippingAddress2(p.shippingAddress2 ?? "");

        setBillingFullName(p.billingFullName ?? p.fullName ?? "");
        setBillingCedula(p.billingCedula ?? "");
        setBillingCity(p.billingCity ?? savedCity);
        setBillingAddress1(p.billingAddress1 ?? "");

        if (p.paymentMethod === "CARD" || p.paymentMethod === "BANK_TRANSFER") {
          setPaymentMethod(p.paymentMethod);
        }
        if (p.cardType === "DEBIT" || p.cardType === "CREDIT") {
          setCardType(p.cardType);
        }
        setCardHolder(p.cardHolder ?? "");
        setCardLast4(p.cardLast4 ?? "");
        setCardExpiry(p.cardExpiry ?? "");
        setBankName(p.bankName ?? "Banco Pichincha");
        if (
          p.bankAccountType === "AHORROS" ||
          p.bankAccountType === "CORRIENTE"
        ) {
          setBankAccountType(p.bankAccountType);
        }
        setBankAccountLast4(p.bankAccountLast4 ?? "");
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          toast("No se pudo cargar tu perfil.", "error");
          setLoading(false);
        }
      });

    loadAddresses();

    return () => {
      active = false;
    };
  }, [toast]);

  const addrProvinceObj = useMemo(
    () =>
      ECUADOR_PROVINCES.find((p) => p.province === addrProvince) ??
      ECUADOR_PROVINCES[0],
    [addrProvince]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanCardDigits = cardNumberFull.replace(/\D/g, "");
    const cleanBankDigits = bankAccountFull.replace(/\D/g, "");

    const resolvedCardLast4 =
      cleanCardDigits.length >= 4 ? cleanCardDigits.slice(-4) : cardLast4;
    const resolvedBankLast4 =
      cleanBankDigits.length >= 4 ? cleanBankDigits.slice(-4) : bankAccountLast4;

    if (
      paymentMethod === "CARD" &&
      cleanCardDigits.length > 0 &&
      cleanCardDigits.length < 13
    ) {
      toast("Ingresa un número de tarjeta válido (mínimo 13 dígitos).", "error");
      return;
    }

    if (
      paymentMethod === "BANK_TRANSFER" &&
      cleanBankDigits.length > 0 &&
      cleanBankDigits.length < 6
    ) {
      toast("Ingresa un número de cuenta bancaria válido.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim() || undefined,
          shippingFullName: shippingFullName.trim() || null,
          shippingCountry: "Ecuador",
          shippingCity: city,
          shippingAddress1: shippingAddress1.trim() || null,
          shippingAddress2: shippingAddress2.trim() || null,
          billingFullName: billingFullName.trim() || null,
          billingCedula: billingCedula.trim() || null,
          billingCountry: "Ecuador",
          billingCity: billingCity.trim() || null,
          billingAddress1: billingAddress1.trim() || null,
          paymentMethod,
          cardType: paymentMethod === "CARD" ? cardType : null,
          cardHolder:
            paymentMethod === "CARD" ? cardHolder.trim() || null : null,
          cardLast4:
            paymentMethod === "CARD" ? resolvedCardLast4 || null : null,
          cardExpiry:
            paymentMethod === "CARD" ? cardExpiry.trim() || null : null,
          bankName: paymentMethod === "BANK_TRANSFER" ? bankName : null,
          bankAccountType:
            paymentMethod === "BANK_TRANSFER" ? bankAccountType : null,
          bankAccountLast4:
            paymentMethod === "BANK_TRANSFER"
              ? resolvedBankLast4 || null
              : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "No se pudieron guardar los cambios.", "error");
        return;
      }

      // Actualizar estado enmascarado y limpiar campos sensibles de memoria
      if (paymentMethod === "CARD" && resolvedCardLast4) {
        setCardLast4(resolvedCardLast4);
        setCardNumberFull("");
        setCardCvv("");
      }
      if (paymentMethod === "BANK_TRANSFER" && resolvedBankLast4) {
        setBankAccountLast4(resolvedBankLast4);
        setBankAccountFull("");
      }
      setEditingPayment(false);

      toast(
        "Perfil y cuenta de pago guardados de forma segura (solo últimos 4 dígitos).",
        "success"
      );
    } catch {
      toast("Error de conexión al guardar el perfil.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async () => {
    if (!addrLine1.trim()) {
      toast("Ingresa la calle principal y secundaria.", "error");
      return;
    }

    setAddingAddress(true);
    try {
      const res = await fetch("/api/profile/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: addrLabel.trim() || "Casa",
          fullName: addrFullName.trim() || fullName || "Cliente",
          country: "Ecuador",
          province: addrProvince,
          city: addrCity,
          address1: addrLine1.trim(),
          address2: addrLine2.trim() || null,
          isDefault: addrIsDefault,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "No se pudo agregar la dirección.", "error");
        return;
      }

      if (data.address?.isDefault) {
        setProvince(data.address.province);
        setCity(data.address.city);
        setShippingFullName(data.address.fullName);
        setShippingAddress1(data.address.address1);
        setShippingAddress2(data.address.address2 ?? "");
      }

      toast("Dirección agregada correctamente.", "success");
      setShowAddressForm(false);
      setAddrLine1("");
      setAddrLine2("");
      setAddrIsDefault(false);
      await loadAddresses();
    } catch {
      toast("Error de conexión al agregar la dirección.", "error");
    } finally {
      setAddingAddress(false);
    }
  };

  const handleSetDefault = async (addr: SavedAddress) => {
    try {
      const res = await fetch("/api/profile/addresses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addressId: addr.id }),
      });
      if (!res.ok) {
        toast("No se pudo establecer como predeterminada.", "error");
        return;
      }
      setProvince(addr.province);
      setCity(addr.city);
      setShippingFullName(addr.fullName);
      setShippingAddress1(addr.address1);
      setShippingAddress2(addr.address2 ?? "");
      toast(
        "Dirección predeterminada actualizada y bloqueada en tu carrito.",
        "success"
      );
      await loadAddresses();
    } catch {
      toast("Error de conexión al actualizar la dirección.", "error");
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      const res = await fetch(`/api/profile/addresses?id=${addressId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast("No se pudo eliminar la dirección.", "error");
        return;
      }
      toast("Dirección eliminada.", "info");
      await loadAddresses();
    } catch {
      toast("Error de conexión al eliminar la dirección.", "error");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl animate-pulse space-y-6">
        <div className="h-12 w-64 rounded-2xl bg-slate-200" />
        <div className="h-72 rounded-2xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <Link
            href="/cart"
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al carrito
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Mi Perfil
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Los datos de envío y cuenta de pago se sincronizan automáticamente con tu carrito.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Guardando...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" /> Guardar cambios
            </>
          )}
        </button>
      </div>

      {/* Datos personales */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2 text-slate-900">
          <User className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-bold">Datos de la cuenta</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Nombre completo
            </label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Correo electrónico
            </label>
            <input
              value={email}
              disabled
              className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
            />
          </div>
        </div>
      </section>

      {/* Libreta de direcciones de entrega (Solo Ecuador) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-900">
            <MapPin className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold">
              Mis direcciones de entrega (Ecuador)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAddressForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" /> Nueva dirección
          </button>
        </div>

        {showAddressForm && (
          <div className="mb-6 space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Etiqueta (Casa, Oficina...)"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
              <input
                value={addrFullName}
                onChange={(e) => setAddrFullName(e.target.value)}
                placeholder="Nombre de quien recibe"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
              <select
                value={addrProvince}
                onChange={(e) => {
                  const next = e.target.value;
                  setAddrProvince(next);
                  const found = ECUADOR_PROVINCES.find(
                    (p) => p.province === next
                  );
                  if (found) setAddrCity(found.cities[0]);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {ECUADOR_PROVINCES.map((p) => (
                  <option key={p.province} value={p.province}>
                    {p.province}
                  </option>
                ))}
              </select>
              <select
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {addrProvinceObj.cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <input
              value={addrLine1}
              onChange={(e) => setAddrLine1(e.target.value)}
              placeholder="Calle principal y secundaria"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <input
              value={addrLine2}
              onChange={(e) => setAddrLine2(e.target.value)}
              placeholder="Referencia (opcional)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={addrIsDefault}
                onChange={(e) => setAddrIsDefault(e.target.checked)}
                className="rounded border-slate-300"
              />
              Establecer como dirección predeterminada
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddressForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={addingAddress}
                onClick={handleAddAddress}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {addingAddress && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Guardar dirección
              </button>
            </div>
          </div>
        )}

        {loadingAddresses ? (
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        ) : addresses.length === 0 ? (
          <p className="text-sm text-slate-500">
            Aún no tienes direcciones guardadas. Agrega tu primera dirección en Ecuador.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {addresses.map((addr) => {
              const ship = calculateShippingCost(
                "Ecuador",
                addr.province,
                addr.city
              );
              return (
                <div
                  key={addr.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                    addr.isDefault
                      ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500/20"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          <Check className="h-3 w-3" /> Predeterminada
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-slate-700">
                      {addr.fullName}
                    </p>
                    <p className="text-slate-600">{addr.address1}</p>
                    {addr.address2 && (
                      <p className="text-slate-500">{addr.address2}</p>
                    )}
                    <p className="font-medium text-indigo-700">
                      {addr.city}, {addr.province} • Envío $
                      {ship.cost.toFixed(2)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    {!addr.isDefault ? (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                      >
                        <Star className="h-3.5 w-3.5" /> Establecer como
                        predeterminada
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Activa y bloqueada en carrito
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="rounded-lg p-1 text-red-500 transition hover:bg-red-50 hover:text-red-700"
                      title="Eliminar dirección"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Método de pago sincronizado */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-900">
            <CreditCard className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold">Cuenta / Método de pago</h2>
          </div>
          {((paymentMethod === "CARD" && cardLast4) ||
            (paymentMethod === "BANK_TRANSFER" && bankAccountLast4)) && (
            <button
              type="button"
              onClick={() => setEditingPayment((v) => !v)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {editingPayment ? "Cancelar edición" : "Cambiar / Editar cuenta"}
            </button>
          )}
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-md">
          <button
            type="button"
            onClick={() => {
              setPaymentMethod("CARD");
              setEditingPayment(true);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
              paymentMethod === "CARD"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <CreditCard className="h-4 w-4" /> Tarjeta
          </button>
          <button
            type="button"
            onClick={() => {
              setPaymentMethod("BANK_TRANSFER");
              setEditingPayment(true);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
              paymentMethod === "BANK_TRANSFER"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Landmark className="h-4 w-4" /> Transferencia
          </button>
        </div>

        {/* Vista enmascarada cuando ya está guardada */}
        {!editingPayment && paymentMethod === "CARD" && cardLast4 && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Tarjeta guardada y sincronizada con tu carrito
              </p>
              <p className="font-mono text-lg font-extrabold tracking-widest text-slate-900">
                •••• •••• •••• {cardLast4}
              </p>
              <p className="text-xs text-slate-600">
                {cardType === "CREDIT" ? "Crédito" : "Débito"}
                {cardHolder ? ` • ${cardHolder}` : ""}
                {cardExpiry ? ` • Vence ${cardExpiry}` : ""}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" /> Protegida
            </span>
          </div>
        )}

        {!editingPayment &&
          paymentMethod === "BANK_TRANSFER" &&
          bankAccountLast4 && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Cuenta bancaria guardada y sincronizada con tu carrito
                </p>
                <p className="font-mono text-lg font-extrabold tracking-widest text-slate-900">
                  {bankName} •••• {bankAccountLast4}
                </p>
                <p className="text-xs text-slate-600">
                  Cuenta de{" "}
                  {bankAccountType === "AHORROS" ? "Ahorros" : "Corriente"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" /> Protegida
              </span>
            </div>
          )}

        {/* Formulario completo para ingresar/actualizar datos */}
        {(editingPayment ||
          (paymentMethod === "CARD" && !cardLast4) ||
          (paymentMethod === "BANK_TRANSFER" && !bankAccountLast4)) && (
          <div className="space-y-4">
            {paymentMethod === "CARD" ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Número de tarjeta
                  </label>
                  <input
                    inputMode="numeric"
                    value={cardNumberFull}
                    onChange={(e) =>
                      setCardNumberFull(formatCardNumber(e.target.value))
                    }
                    placeholder="4532 1234 5678 9012"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tipo de tarjeta
                  </label>
                  <select
                    value={cardType}
                    onChange={(e) =>
                      setCardType(e.target.value as "DEBIT" | "CREDIT")
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="CREDIT">Crédito</option>
                    <option value="DEBIT">Débito</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nombre del titular
                  </label>
                  <input
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Como aparece en la tarjeta"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Vencimiento (MM/AA)
                  </label>
                  <input
                    inputMode="numeric"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                    placeholder="08/29"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    CVV (no se almacena)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) =>
                      setCardCvv(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="•••"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Banco
                  </label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="Banco Pichincha">Banco Pichincha</option>
                    <option value="Banco Guayaquil">Banco Guayaquil</option>
                    <option value="Produbanco">Produbanco</option>
                    <option value="Banco del Pacífico">Banco del Pacífico</option>
                    <option value="Cooperativa JEP">Cooperativa JEP</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tipo de cuenta
                  </label>
                  <select
                    value={bankAccountType}
                    onChange={(e) =>
                      setBankAccountType(
                        e.target.value as "AHORROS" | "CORRIENTE"
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="AHORROS">Ahorros</option>
                    <option value="CORRIENTE">Corriente</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Número completo de cuenta
                  </label>
                  <input
                    inputMode="numeric"
                    value={bankAccountFull}
                    onChange={(e) =>
                      setBankAccountFull(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="2200123456"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500">
              Por seguridad, al pulsar <strong>Guardar cambios</strong> solo conservaremos y mostraremos los <strong>últimos 4 dígitos</strong>.
            </p>
          </div>
        )}
      </section>

      {/* Facturación */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2 text-slate-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold">Datos de facturación</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Razón social / Nombre
            </label>
            <input
              value={billingFullName}
              onChange={(e) => setBillingFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Cédula / RUC
            </label>
            <input
              value={billingCedula}
              onChange={(e) => setBillingCedula(e.target.value)}
              placeholder="1800000000001"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Ciudad de facturación
            </label>
            <input
              value={billingCity}
              onChange={(e) => setBillingCity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Dirección fiscal
            </label>
            <input
              value={billingAddress1}
              onChange={(e) => setBillingAddress1(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </section>
    </form>
  );
}
