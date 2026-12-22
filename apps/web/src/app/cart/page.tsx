"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  CheckCircle2,
  Copy,
  ShieldCheck,
  Truck,
  Package,
  Hash,
  Loader2,
  CreditCard,
  Landmark,
  X,
  MapPin,
  UserCheck,
  Lock,
} from "lucide-react";
import { useCart } from "@/components/CartContext";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import {
  ECUADOR_PROVINCES,
  calculateShippingCost,
  findProvinceByCity,
} from "@/lib/shipping";

type PaymentMethod = "CARD" | "BANK_TRANSFER";

interface OrderConfirmation {
  orderId: string;
  orderNumber: string;
  trackingCode: string;
  status: string;
  totalAmount: number;
  shippingCost: number;
  shippingLabel: string;
  paymentMethod: PaymentMethod;
}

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

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, totalPrice, totalItems } =
    useCart();
  const { toast, confirmAction } = useUiFeedback();

  const [processing, setProcessing] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [isAddressLocked, setIsAddressLocked] = useState(false);
  const [lockedLabel, setLockedLabel] = useState("");

  const [province, setProvince] = useState<string>("Tungurahua");
  const [city, setCity] = useState<string>("Ambato");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [shippingFullName, setShippingFullName] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CARD");
  const [cardType, setCardType] = useState<"DEBIT" | "CREDIT">("CREDIT");
  const [cardHolder, setCardHolder] = useState("");
  const [cardLast4, setCardLast4] = useState("");
  const [bankName, setBankName] = useState("Banco Pichincha");
  const [bankAccountType, setBankAccountType] = useState<"AHORROS" | "CORRIENTE">(
    "AHORROS"
  );
  const [bankAccountLast4, setBankAccountLast4] = useState("");
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProfileAndAddresses() {
      try {
        const [profileRes, addrRes] = await Promise.all([
          fetch("/api/profile", { cache: "no-store" }),
          fetch("/api/profile/addresses", { cache: "no-store" }),
        ]);

        if (!active) return;

        if (profileRes.ok) {
          const data = await profileRes.json();
          if (data?.profile) {
            const p = data.profile;
            setHasSavedProfile(true);
            if (p.shippingFullName) setShippingFullName(p.shippingFullName);
            else if (p.fullName) setShippingFullName(p.fullName);

            if (p.shippingCity) {
              setCity(p.shippingCity);
              setProvince(findProvinceByCity(p.shippingCity));
            }
            if (p.shippingAddress1) setAddress1(p.shippingAddress1);
            if (p.shippingAddress2) setAddress2(p.shippingAddress2);

            if (p.paymentMethod === "CARD" || p.paymentMethod === "BANK_TRANSFER") {
              setPaymentMethod(p.paymentMethod);
            }
            if (p.cardType === "DEBIT" || p.cardType === "CREDIT") {
              setCardType(p.cardType);
            }
            if (p.cardHolder) setCardHolder(p.cardHolder);
            if (p.cardLast4) setCardLast4(p.cardLast4);
            if (p.bankName) setBankName(p.bankName);
            if (
              p.bankAccountType === "AHORROS" ||
              p.bankAccountType === "CORRIENTE"
            ) {
              setBankAccountType(p.bankAccountType);
            }
            if (p.bankAccountLast4) setBankAccountLast4(p.bankAccountLast4);
          }
        }

        if (addrRes.ok) {
          const addrData = await addrRes.json();
          const defaultAddr: SavedAddress | undefined = addrData?.addresses?.find(
            (a: SavedAddress) => a.isDefault
          );
          if (defaultAddr) {
            setProvince(defaultAddr.province);
            setCity(defaultAddr.city);
            setShippingFullName(defaultAddr.fullName);
            setAddress1(defaultAddr.address1);
            setAddress2(defaultAddr.address2 ?? "");
            setLockedLabel(defaultAddr.label);
            setIsAddressLocked(true);
          }
        }
      } catch {
        // Silenciar error de red inicial si no ha iniciado sesión
      } finally {
        if (active) setProfileLoaded(true);
      }
    }

    loadProfileAndAddresses();

    return () => {
      active = false;
    };
  }, []);

  const currentProvinceObj = useMemo(
    () =>
      ECUADOR_PROVINCES.find((p) => p.province === province) ??
      ECUADOR_PROVINCES[0],
    [province]
  );

  const shipping = useMemo(
    () => calculateShippingCost("Ecuador", province, city),
    [province, city]
  );

  const grandTotal = totalPrice + shipping.cost;

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copiado al portapapeles.`, "info");
    } catch {
      toast(`No se pudo copiar ${label}.`, "error");
    }
  };

  const handleClearCart = async () => {
    const ok = await confirmAction({
      title: "Vaciar carrito",
      message: "¿Seguro que deseas eliminar todos los productos de tu carrito?",
      confirmText: "Sí, vaciar",
      cancelText: "Cancelar",
      danger: true,
    });
    if (!ok) return;
    clearCart();
    toast("El carrito ha sido vaciado.", "info");
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;

    if (!shipping.allowed) {
      toast(
        shipping.error ?? "Solo realizamos envíos dentro de Ecuador.",
        "error"
      );
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          shippingAddress: {
            fullName: shippingFullName.trim() || undefined,
            country: "Ecuador",
            province,
            city,
            address1: address1.trim() || undefined,
            address2: address2.trim() || undefined,
          },
          payment: {
            method: paymentMethod,
            ...(paymentMethod === "CARD"
              ? {
                  cardType,
                  cardHolder: cardHolder.trim() || undefined,
                  cardLast4: cardLast4.trim() || undefined,
                }
              : {
                  bankName,
                  bankAccountType,
                  bankAccountLast4: bankAccountLast4.trim() || undefined,
                }),
          },
          syncProfile: true,
        }),
      });

      const data = await res.json();

      if (res.status === 401) {
        toast("Debes iniciar sesión para finalizar tu compra.", "info");
        return;
      }

      if (!res.ok) {
        toast(data.error ?? "No se pudo procesar tu pedido.", "error");
        return;
      }

      clearCart();

      setConfirmation({
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        trackingCode: data.trackingCode,
        status: data.status ?? "PAGADO",
        totalAmount: Number(data.totalAmount ?? grandTotal),
        shippingCost: Number(data.shippingCost ?? shipping.cost),
        shippingLabel: data.shippingLabel ?? shipping.label,
        paymentMethod,
      });

      toast("¡Pedido confirmado y pagado correctamente!", "success");
    } catch {
      toast("Error de conexión al procesar la compra.", "error");
    } finally {
      setProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="space-y-8">
        {confirmation && (
          <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-xl">
            <div className="relative bg-gradient-to-r from-emerald-600 to-teal-600 p-7 text-center text-white">
              <button
                onClick={() => setConfirmation(null)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-emerald-100 transition hover:bg-white/20 hover:text-white"
                title="Cerrar aviso"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                <CheckCircle2 className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                ¡Compra realizada con éxito!
              </h2>
              <p className="mt-1 text-sm text-emerald-50">
                Tu pedido ya fue enviado al vendedor. Tu carrito quedó vacío para tu próxima compra.
              </p>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Número de Pedido
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-base font-extrabold text-slate-900">
                      <Hash className="h-4 w-4 text-slate-400" />
                      {confirmation.orderNumber}
                    </span>
                    <button
                      onClick={() =>
                        handleCopy(confirmation.orderNumber, "Número de pedido")
                      }
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                    Código de Seguimiento
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-base font-extrabold text-indigo-900">
                      {confirmation.trackingCode}
                    </span>
                    <button
                      onClick={() =>
                        handleCopy(
                          confirmation.trackingCode,
                          "Código de seguimiento"
                        )
                      }
                      className="rounded-lg p-1.5 text-indigo-600 transition hover:bg-indigo-100"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 px-5 py-3.5 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Estado
                  </p>
                  <span className="mt-1 inline-flex rounded-full bg-blue-50 px-3 py-0.5 text-xs font-bold text-blue-700 ring-1 ring-inset ring-blue-600/20">
                    {confirmation.status}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Envío
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {confirmation.shippingLabel} ($
                    {confirmation.shippingCost.toFixed(2)})
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Método de Pago
                  </p>
                  <p className="mt-1 font-bold text-slate-800">
                    {confirmation.paymentMethod === "CARD"
                      ? "Tarjeta"
                      : "Transferencia"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Pagado
                  </p>
                  <p className="text-xl font-extrabold text-slate-900">
                    ${confirmation.totalAmount.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard/customer"
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
                >
                  <Package className="h-4 w-4" /> Ver en Mis Pedidos
                </Link>
                <button
                  onClick={() => setConfirmation(null)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cerrar confirmación
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
            <ShoppingCart className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Tu carrito está vacío
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Explora los productos de nuestros vendedores verificados y agrega tus favoritos para tu próxima compra.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
          >
            Explorar catálogo <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Tu Carrito
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tienes{" "}
            <span className="font-bold text-slate-800">
              {totalItems} {totalItems === 1 ? "producto" : "productos"}
            </span>{" "}
            listos para finalizar la compra.
          </p>
        </div>

        <button
          onClick={handleClearCart}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" /> Vaciar carrito
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Columna Izquierda: Productos */}
        <div className="space-y-4 lg:col-span-8">
          {items.map((item) => {
            const lineTotal = item.price * item.quantity;
            return (
              <div
                key={item.productId}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300 sm:flex-row sm:items-center"
              >
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <Package className="h-8 w-8" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-base font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Precio unitario:{" "}
                    <span className="font-semibold text-slate-700">
                      ${item.price.toFixed(2)}
                    </span>
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity - 1)
                        }
                        className="rounded-l-xl px-2.5 py-1.5 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-sm font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity + 1)
                        }
                        className="rounded-r-xl px-2.5 py-1.5 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        removeItem(item.productId);
                        toast("Producto eliminado del carrito.", "info");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 transition hover:text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Quitar
                    </button>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium text-slate-400">Subtotal</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    ${lineTotal.toFixed(2)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Columna Derecha: Perfil sincronizado + Envío por Provincia/Ciudad + Pago */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Envío y Pago</h2>
              {profileLoaded && hasSavedProfile && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  <UserCheck className="h-3 w-3" /> Perfil sincronizado
                </span>
              )}
            </div>

            {/* Destino de entrega (Solo Ecuador por provincia y ciudad) */}
            <div className="space-y-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-indigo-800">
                  <MapPin className="h-3.5 w-3.5" /> Destino de entrega (Solo Ecuador)
                </div>
              </div>

              {isAddressLocked && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] font-medium text-amber-800">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    Predeterminada{lockedLabel ? ` (${lockedLabel})` : ""} bloqueada
                  </span>
                  <Link
                    href="/profile"
                    className="shrink-0 font-bold text-indigo-700 underline"
                  >
                    Cambiar
                  </Link>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    País
                  </label>
                  <input
                    value="Ecuador"
                    disabled
                    className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 font-semibold text-slate-700"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    Provincia
                  </label>
                  <select
                    value={province}
                    disabled={isAddressLocked}
                    onChange={(e) => {
                      const nextProv = e.target.value;
                      setProvince(nextProv);
                      const found = ECUADOR_PROVINCES.find(
                        (p) => p.province === nextProv
                      );
                      if (found && found.cities.length > 0) {
                        setCity(found.cities[0]);
                      }
                    }}
                    className={`w-full rounded-lg border px-2.5 py-2 outline-none ${
                      isAddressLocked
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-600"
                        : "border-slate-300 bg-white focus:border-indigo-500"
                    }`}
                  >
                    {ECUADOR_PROVINCES.map((p) => (
                      <option key={p.province} value={p.province}>
                        {p.province}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    Ciudad
                  </label>
                  <select
                    value={city}
                    disabled={isAddressLocked}
                    onChange={(e) => setCity(e.target.value)}
                    className={`w-full rounded-lg border px-2.5 py-2 outline-none ${
                      isAddressLocked
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-600"
                        : "border-slate-300 bg-white focus:border-indigo-500"
                    }`}
                  >
                    {currentProvinceObj.cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                value={shippingFullName}
                disabled={isAddressLocked}
                onChange={(e) => setShippingFullName(e.target.value)}
                placeholder="Nombre de quien recibe"
                className={`w-full rounded-lg border px-2.5 py-2 outline-none ${
                  isAddressLocked
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-600"
                    : "border-slate-300 bg-white focus:border-indigo-500"
                }`}
              />
              <input
                value={address1}
                disabled={isAddressLocked}
                onChange={(e) => setAddress1(e.target.value)}
                placeholder="Calle principal y secundaria"
                className={`w-full rounded-lg border px-2.5 py-2 outline-none ${
                  isAddressLocked
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-600"
                    : "border-slate-300 bg-white focus:border-indigo-500"
                }`}
              />

              <p className="text-[11px] font-medium text-indigo-700">
                {shipping.label}: <strong>${shipping.cost.toFixed(2)}</strong> •{" "}
                {shipping.eta}
              </p>
            </div>

            {/* Selector de método de pago */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Método de pago
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    paymentMethod === "CARD"
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <CreditCard className="h-4 w-4" /> Tarjeta
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("BANK_TRANSFER")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    paymentMethod === "BANK_TRANSFER"
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Landmark className="h-4 w-4" /> Transferencia
                </button>
              </div>

              {paymentMethod === "CARD" && cardLast4 && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-emerald-800">
                  Tarjeta guardada: •••• •••• •••• {cardLast4}
                </p>
              )}

              {paymentMethod === "BANK_TRANSFER" && bankAccountLast4 && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-emerald-800">
                  Cuenta guardada: {bankName} •••• {bankAccountLast4}
                </p>
              )}

              {paymentMethod === "CARD" ? (
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                  <select
                    value={cardType}
                    onChange={(e) =>
                      setCardType(e.target.value as "DEBIT" | "CREDIT")
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 outline-none focus:border-indigo-500"
                  >
                    <option value="CREDIT">Tarjeta de Crédito</option>
                    <option value="DEBIT">Tarjeta de Débito</option>
                  </select>
                  <input
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Titular de la tarjeta"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 outline-none focus:border-indigo-500"
                  />
                  <input
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) =>
                      setCardLast4(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="Últimos 4 dígitos de la tarjeta"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 outline-none focus:border-indigo-500"
                  />
                </div>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 outline-none focus:border-indigo-500"
                  >
                    <option value="Banco Pichincha">Banco Pichincha</option>
                    <option value="Banco Guayaquil">Banco Guayaquil</option>
                    <option value="Produbanco">Produbanco</option>
                    <option value="Banco del Pacífico">Banco del Pacífico</option>
                    <option value="Cooperativa JEP">Cooperativa JEP</option>
                  </select>
                  <select
                    value={bankAccountType}
                    onChange={(e) =>
                      setBankAccountType(
                        e.target.value as "AHORROS" | "CORRIENTE"
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 outline-none focus:border-indigo-500"
                  >
                    <option value="AHORROS">Cuenta de Ahorros</option>
                    <option value="CORRIENTE">Cuenta Corriente</option>
                  </select>
                  <input
                    maxLength={4}
                    value={bankAccountLast4}
                    onChange={(e) =>
                      setBankAccountLast4(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="Últimos 4 dígitos de la cuenta"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2.5 border-y border-slate-100 py-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Productos ({totalItems})</span>
                <span className="font-semibold text-slate-900">
                  ${totalPrice.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{shipping.label}</span>
                <span className="font-semibold text-indigo-700">
                  ${shipping.cost.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-base font-bold text-slate-900">
                Total a pagar
              </span>
              <span className="text-2xl font-extrabold text-slate-900">
                ${grandTotal.toFixed(2)}
              </span>
            </div>

            <button
              onClick={handleCheckout}
              disabled={processing || !shipping.allowed}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-[0.99] disabled:opacity-60"
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Procesando pago...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" /> Confirmar y Pagar
                </>
              )}
            </button>

            <p className="text-center text-[11px] text-slate-500">
              Tus cambios de dirección y pago se sincronizan automáticamente con{" "}
              <Link
                href="/profile"
                className="font-semibold text-indigo-600 hover:underline"
              >
                tu perfil
              </Link>
              .
            </p>

            <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Compra protegida con código de seguimiento único</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>Tarifas reales por provincia (desde $2.50 en Ambato)</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
