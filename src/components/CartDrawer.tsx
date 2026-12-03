import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Hash,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { CartItem, Dish, OrderModality, PaymentMethod, RestaurantConfig } from '../types';
import { buildOrderWhatsAppUrl, formatUYU } from '../utils/storage';
import { DishImage, WhatsAppLogoIcon } from './LosHermanosEmblem';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  dishes: Dish[];
  config: RestaurantConfig;
  onSetQuantity: (dishId: string, qty: number) => void;
  onRemoveItem: (dishId: string) => void;
  onClearCart: () => void;
  onGoToMenu: () => void;
}

type CheckoutStep = 'items' | 'details';

interface FieldErrors {
  customerName?: string;
  address?: string;
  phone?: string;
  tableNumber?: string;
}

const QUICK_TABLES = ['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4', 'Mesa 5', 'Terraza'];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  dishes,
  config,
  onSetQuantity,
  onRemoveItem,
  onClearCart,
  onGoToMenu,
}) => {
  const [step, setStep] = useState<CheckoutStep>('items');
  const [modality, setModality] = useState<OrderModality>('Delivery');
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const addressRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const tableRef = useRef<HTMLInputElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  const detailedItems = useMemo(() => {
    return cart
      .map((item) => {
        const dish = dishes.find((d) => d.id === item.dishId);
        if (!dish || dish.outOfStock) return null;
        return { dish, quantity: item.quantity };
      })
      .filter((x): x is { dish: Dish; quantity: number } => x !== null);
  }, [cart, dishes]);

  const totalAmount = useMemo(() => {
    return detailedItems.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  }, [detailedItems]);

  const totalUnits = useMemo(() => {
    return detailedItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [detailedItems]);

  // Reset to step 1 if drawer closes or cart empties
  useEffect(() => {
    if (!open || detailedItems.length === 0) {
      setStep('items');
      setErrors({});
      setAttemptedSubmit(false);
    }
  }, [open, detailedItems.length]);

  useEffect(() => {
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [step]);

  const validateFields = (): FieldErrors => {
    const next: FieldErrors = {};
    if (customerName.trim().length < 2) {
      next.customerName = 'Ingresá tu nombre (obligatorio).';
    }
    if (modality === 'Delivery') {
      if (address.trim().length < 4) {
        next.address = 'Ingresá calle, número o referencia de entrega (obligatorio).';
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 7) {
        next.phone = 'Ingresá un número de teléfono válido (mín. 7 dígitos).';
      }
    } else {
      if (!tableNumber.trim()) {
        next.tableNumber = 'Indicá en qué mesa estás ubicado (obligatorio).';
      }
    }
    return next;
  };

  const isFormComplete = useMemo(() => {
    if (customerName.trim().length < 2) return false;
    if (modality === 'Delivery') {
      return address.trim().length >= 4 && phone.replace(/\D/g, '').length >= 7;
    }
    return tableNumber.trim().length >= 1;
  }, [customerName, modality, address, phone, tableNumber]);

  const missingSummary = useMemo(() => {
    const missing: string[] = [];
    if (customerName.trim().length < 2) missing.push('nombre');
    if (modality === 'Delivery') {
      if (address.trim().length < 4) missing.push('ubicación');
      if (phone.replace(/\D/g, '').length < 7) missing.push('teléfono');
    } else if (!tableNumber.trim()) {
      missing.push('número de mesa');
    }
    return missing;
  }, [customerName, modality, address, phone, tableNumber]);

  if (!open) return null;

  const handleModalityChange = (nextModality: OrderModality) => {
    setModality(nextModality);
    setErrors({});
    setAttemptedSubmit(false);
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (detailedItems.length === 0) return;

    setAttemptedSubmit(true);
    const nextErrors = validateFields();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.customerName) nameRef.current?.focus();
      else if (nextErrors.address) addressRef.current?.focus();
      else if (nextErrors.phone) phoneRef.current?.focus();
      else if (nextErrors.tableNumber) tableRef.current?.focus();
      return;
    }

    const url = buildOrderWhatsAppUrl({
      config,
      items: detailedItems,
      modality,
      customerName,
      address,
      phone,
      tableNumber,
      paymentMethod,
      note,
    });

    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Tu pedido"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md bg-[#14100E] text-[#F5EFE6] border-t md:border-t-0 md:border-l border-[rgba(255,248,238,0.1)] rounded-t-3xl md:rounded-none max-h-[94vh] md:max-h-screen md:h-full flex flex-col animate-sheet-up md:animate-drawer-left"
      >
        {/* Mobile grab handle */}
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[rgba(255,248,238,0.18)]" />
        </div>

        {/* Header */}
        <div className="px-6 py-4 border-b border-[rgba(255,248,238,0.08)]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {step === 'details' && detailedItems.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep('items')}
                  aria-label="Volver a los platos"
                  className="w-9 h-9 rounded-full bg-[#1D1714] border border-[rgba(255,248,238,0.1)] flex items-center justify-center text-[#F5EFE6] hover:border-[#C84B1C] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <ShoppingBag className="w-5 h-5 text-[#C99A45]" strokeWidth={1.75} />
              )}
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F5EFE6] leading-tight">
                  {step === 'items' ? 'Tu Pedido' : 'Datos del Pedido'}
                </h2>
                <p className="text-xs text-[#A39689] tabular-nums">
                  {totalUnits === 0
                    ? 'Sin platos agregados'
                    : `${totalUnits} ${totalUnits === 1 ? 'unidad' : 'unidades'} · ${formatUYU(totalAmount)}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {detailedItems.length > 0 && step === 'items' && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="px-2.5 py-1.5 text-xs text-[#A39689] hover:text-[#F5EFE6] transition-colors cursor-pointer"
                >
                  Vaciar
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar carrito"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#A39689] hover:text-[#F5EFE6] hover:bg-[#1D1714] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 2-Step Guided Progress Bar */}
          {detailedItems.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStep('items')}
                className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
                  step === 'items'
                    ? 'bg-[#1D1714] border-[#C99A45]/60 text-[#F5EFE6]'
                    : 'bg-transparent border-[rgba(255,248,238,0.08)] text-[#A39689] hover:text-[#F5EFE6]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums ${
                    step === 'items'
                      ? 'bg-[#C84B1C] text-[#F5EFE6]'
                      : 'bg-[#2B221D] text-[#C99A45]'
                  }`}
                >
                  1
                </span>
                <span>Tus platos</span>
              </button>
              <button
                type="button"
                onClick={() => setStep('details')}
                className={`py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
                  step === 'details'
                    ? 'bg-[#1D1714] border-[#C99A45]/60 text-[#F5EFE6]'
                    : 'bg-transparent border-[rgba(255,248,238,0.08)] text-[#A39689] hover:text-[#F5EFE6]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums ${
                    step === 'details'
                      ? 'bg-[#C84B1C] text-[#F5EFE6]'
                      : 'bg-[#2B221D] text-[#A39689]'
                  }`}
                >
                  2
                </span>
                <span>Entrega y datos</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div ref={bodyScrollRef} className="flex-1 overflow-y-auto px-6 py-5">
          {detailedItems.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-full bg-[#1D1714] border border-[rgba(255,248,238,0.08)] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#8C7E72]" strokeWidth={1.5} />
              </div>
              <p className="font-display text-lg text-[#F5EFE6]">Tu pedido está vacío</p>
              <p className="text-sm text-[#A39689] mt-1 max-w-xs">
                Elegí tus cortes a la leña o minutas desde la carta para armar tu pedido.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToMenu();
                }}
                className="mt-6 px-5 py-2.5 text-sm font-semibold text-[#F5EFE6] bg-[#C84B1C] hover:bg-[#B03F15] rounded-lg transition-colors cursor-pointer"
              >
                Explorar La Carta
              </button>
            </div>
          ) : step === 'items' ? (
            /* STEP 1: REVIEW DISHES */
            <div className="space-y-4">
              {detailedItems.map(({ dish, quantity }) => (
                <div
                  key={dish.id}
                  className="flex gap-3.5 p-3 rounded-xl bg-[#1D1714] border border-[rgba(255,248,238,0.08)]"
                >
                  <DishImage
                    image={dish.image}
                    alt={dish.name}
                    className="w-18 h-18 rounded-lg shrink-0 border border-[rgba(255,248,238,0.08)]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-sm text-[#F5EFE6] leading-snug">
                        {dish.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(dish.id)}
                        aria-label={`Quitar ${dish.name}`}
                        className="p-1 text-[#8C7E72] hover:text-[#E58D6B] transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#C99A45] font-semibold mt-0.5 tabular-nums">
                      {formatUYU(dish.price * quantity)}
                      {quantity > 1 && (
                        <span className="text-[#8C7E72] font-normal ml-1.5">
                          ({formatUYU(dish.price)} c/u)
                        </span>
                      )}
                    </p>

                    <div className="mt-2.5 inline-flex items-center rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)]">
                      <button
                        type="button"
                        onClick={() => onSetQuantity(dish.id, quantity - 1)}
                        aria-label="Restar unidad"
                        className="w-8 h-8 flex items-center justify-center text-[#F5EFE6] hover:bg-[rgba(255,248,238,0.06)] rounded-l-lg transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        aria-label={`Cantidad de ${dish.name}`}
                        value={quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (Number.isNaN(val)) return;
                          onSetQuantity(dish.id, Math.max(1, Math.min(99, val)));
                        }}
                        className="w-10 h-8 text-center text-xs font-semibold text-[#F5EFE6] bg-transparent tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => onSetQuantity(dish.id, Math.min(99, quantity + 1))}
                        aria-label="Sumar unidad"
                        disabled={quantity >= 99}
                        className="w-8 h-8 flex items-center justify-center text-[#F5EFE6] hover:bg-[rgba(255,248,238,0.06)] disabled:opacity-40 rounded-r-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToMenu();
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[rgba(255,248,238,0.16)] text-xs font-medium text-[#A39689] hover:text-[#F5EFE6] hover:border-[rgba(255,248,238,0.3)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar más platos de la carta</span>
              </button>
            </div>
          ) : (
            /* STEP 2: INTUITIVE TWO-MODALITY CHECKOUT FORM WITH MANDATORY FIELDS */
            <form id="cart-checkout-form" onSubmit={handleCheckout} noValidate className="space-y-5">
              {/* Compact Order Summary */}
              <div className="p-3.5 rounded-xl bg-[#1D1714] border border-[rgba(255,248,238,0.08)] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F5EFE6] truncate">
                    {detailedItems.map((i) => `x${i.quantity} ${i.dish.name}`).join(' · ')}
                  </p>
                  <p className="text-[11px] text-[#A39689] mt-0.5 tabular-nums">
                    {totalUnits} {totalUnits === 1 ? 'plato' : 'platos'} · Total {formatUYU(totalAmount)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('items')}
                  className="text-xs font-semibold text-[#C99A45] hover:text-[#F5EFE6] shrink-0 cursor-pointer"
                >
                  Modificar
                </button>
              </div>

              {/* Modality Selector: ONLY Delivery or Consumo en mesa */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#A39689] mb-2.5">
                  ¿Cómo querés recibir tu pedido?
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleModalityChange('Delivery')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      modality === 'Delivery'
                        ? 'bg-[#C84B1C]/15 border-[#C84B1C] text-[#F5EFE6]'
                        : 'bg-[#1D1714] border-[rgba(255,248,238,0.08)] text-[#A39689] hover:border-[rgba(255,248,238,0.2)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <Bike
                        className={`w-5 h-5 ${
                          modality === 'Delivery' ? 'text-[#C84B1C]' : 'text-[#8C7E72]'
                        }`}
                      />
                      {modality === 'Delivery' && (
                        <CheckCircle2 className="w-4 h-4 text-[#C84B1C]" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#F5EFE6]">Delivery</p>
                    <p className="text-[11px] text-[#A39689] mt-0.5">Envío a domicilio</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModalityChange('Consumo en mesa')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      modality === 'Consumo en mesa'
                        ? 'bg-[#C84B1C]/15 border-[#C84B1C] text-[#F5EFE6]'
                        : 'bg-[#1D1714] border-[rgba(255,248,238,0.08)] text-[#A39689] hover:border-[rgba(255,248,238,0.2)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <UtensilsCrossed
                        className={`w-5 h-5 ${
                          modality === 'Consumo en mesa' ? 'text-[#C84B1C]' : 'text-[#8C7E72]'
                        }`}
                      />
                      {modality === 'Consumo en mesa' && (
                        <CheckCircle2 className="w-4 h-4 text-[#C84B1C]" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#F5EFE6]">En mesa</p>
                    <p className="text-[11px] text-[#A39689] mt-0.5">Consumo en el local</p>
                  </button>
                </div>
              </div>

              {/* Mandatory Fields Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#A39689]">
                    Datos obligatorios
                  </p>
                  <span className="text-[11px] text-[#C99A45]">* Campos requeridos</span>
                </div>

                {/* Mandatory: Customer Name */}
                <div>
                  <label
                    htmlFor="cart-name"
                    className="flex items-center justify-between text-xs font-medium text-[#F5EFE6] mb-1.5"
                  >
                    <span>
                      Tu nombre <span className="text-[#C84B1C]">*</span>
                    </span>
                    {customerName.trim().length >= 2 && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#C99A45]" />
                    )}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#8C7E72] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={nameRef}
                      id="cart-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errors.customerName) {
                          setErrors((prev) => ({ ...prev, customerName: undefined }));
                        }
                      }}
                      placeholder="Ingresá tu nombre"
                      aria-invalid={Boolean(errors.customerName)}
                      className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#1D1714] border text-[#F5EFE6] placeholder-[#6B5F55] focus:outline-none transition-colors ${
                        errors.customerName
                          ? 'border-[#E58D6B] focus:border-[#E58D6B]'
                          : 'border-[rgba(255,248,238,0.12)] focus:border-[#C84B1C]'
                      }`}
                    />
                  </div>
                  {errors.customerName && (
                    <p role="alert" className="mt-1.5 text-xs text-[#E58D6B] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.customerName}</span>
                    </p>
                  )}
                </div>

                {/* Delivery-specific mandatory fields: Address + Phone */}
                {modality === 'Delivery' ? (
                  <>
                    <div>
                      <label
                        htmlFor="cart-address"
                        className="flex items-center justify-between text-xs font-medium text-[#F5EFE6] mb-1.5"
                      >
                        <span>
                          Ubicación / Dirección de entrega <span className="text-[#C84B1C]">*</span>
                        </span>
                        {address.trim().length >= 4 && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#C99A45]" />
                        )}
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#8C7E72] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={addressRef}
                          id="cart-address"
                          type="text"
                          required
                          autoComplete="street-address"
                          value={address}
                          onChange={(e) => {
                            setAddress(e.target.value);
                            if (errors.address) {
                              setErrors((prev) => ({ ...prev, address: undefined }));
                            }
                          }}
                          placeholder="Calle, número de puerta y esquina o referencia"
                          aria-invalid={Boolean(errors.address)}
                          className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#1D1714] border text-[#F5EFE6] placeholder-[#6B5F55] focus:outline-none transition-colors ${
                            errors.address
                              ? 'border-[#E58D6B] focus:border-[#E58D6B]'
                              : 'border-[rgba(255,248,238,0.12)] focus:border-[#C84B1C]'
                          }`}
                        />
                      </div>
                      {errors.address && (
                        <p role="alert" className="mt-1.5 text-xs text-[#E58D6B] flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.address}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="cart-phone"
                        className="flex items-center justify-between text-xs font-medium text-[#F5EFE6] mb-1.5"
                      >
                        <span>
                          Número de teléfono <span className="text-[#C84B1C]">*</span>
                        </span>
                        {phone.replace(/\D/g, '').length >= 7 && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#C99A45]" />
                        )}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#8C7E72] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={phoneRef}
                          id="cart-phone"
                          type="tel"
                          inputMode="tel"
                          required
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (errors.phone) {
                              setErrors((prev) => ({ ...prev, phone: undefined }));
                            }
                          }}
                          placeholder="Ej. 094 123 456"
                          aria-invalid={Boolean(errors.phone)}
                          className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#1D1714] border text-[#F5EFE6] placeholder-[#6B5F55] tabular-nums focus:outline-none transition-colors ${
                            errors.phone
                              ? 'border-[#E58D6B] focus:border-[#E58D6B]'
                              : 'border-[rgba(255,248,238,0.12)] focus:border-[#C84B1C]'
                          }`}
                        />
                      </div>
                      {errors.phone && (
                        <p role="alert" className="mt-1.5 text-xs text-[#E58D6B] flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.phone}</span>
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  /* Table-specific mandatory field: Table Number + quick tap selectors */
                  <div>
                    <label
                      htmlFor="cart-table"
                      className="flex items-center justify-between text-xs font-medium text-[#F5EFE6] mb-1.5"
                    >
                      <span>
                        ¿En qué mesa estás? <span className="text-[#C84B1C]">*</span>
                      </span>
                      {tableNumber.trim().length >= 1 && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#C99A45]" />
                      )}
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-[#8C7E72] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={tableRef}
                        id="cart-table"
                        type="text"
                        required
                        value={tableNumber}
                        onChange={(e) => {
                          setTableNumber(e.target.value);
                          if (errors.tableNumber) {
                            setErrors((prev) => ({ ...prev, tableNumber: undefined }));
                          }
                        }}
                        placeholder="Ej. Mesa 4 o Terraza 2"
                        aria-invalid={Boolean(errors.tableNumber)}
                        className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-[#1D1714] border text-[#F5EFE6] placeholder-[#6B5F55] focus:outline-none transition-colors ${
                          errors.tableNumber
                            ? 'border-[#E58D6B] focus:border-[#E58D6B]'
                            : 'border-[rgba(255,248,238,0.12)] focus:border-[#C84B1C]'
                        }`}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {QUICK_TABLES.map((t) => {
                        const selected = tableNumber.trim().toLowerCase() === t.toLowerCase();
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => {
                              setTableNumber(t);
                              if (errors.tableNumber) {
                                setErrors((prev) => ({ ...prev, tableNumber: undefined }));
                              }
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#C84B1C] border-[#C84B1C] text-[#F5EFE6]'
                                : 'bg-[#1D1714] border-[rgba(255,248,238,0.1)] text-[#A39689] hover:text-[#F5EFE6]'
                            }`}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                    {errors.tableNumber && (
                      <p role="alert" className="mt-1.5 text-xs text-[#E58D6B] flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.tableNumber}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-medium text-[#A39689] mb-2">
                  Método de pago
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#1D1714] rounded-xl border border-[rgba(255,248,238,0.08)]">
                  {(['Efectivo', 'Tarjeta', 'Transferencia'] as const).map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#2B221D] text-[#F5EFE6] border border-[rgba(255,248,238,0.16)]'
                            : 'text-[#A39689] hover:text-[#F5EFE6]'
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Kitchen Note */}
              <div>
                <label htmlFor="cart-note" className="block text-xs font-medium text-[#A39689] mb-1.5">
                  Nota para cocina (opcional)
                </label>
                <input
                  id="cart-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ej. Carne bien cocida, sin sal, cambio de $1000..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#1D1714] border border-[rgba(255,248,238,0.1)] text-[#F5EFE6] placeholder-[#6B5F55] focus:outline-none focus:border-[#C84B1C]"
                />
              </div>
            </form>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {detailedItems.length > 0 && (
          <div className="px-6 py-4 pb-safe border-t border-[rgba(255,248,238,0.08)] bg-[#14100E]">
            <div className="flex items-baseline justify-between mb-3">
              <span className="text-sm text-[#A39689]">Total final</span>
              <span className="font-display text-2xl font-semibold text-[#C99A45] tabular-nums">
                {formatUYU(totalAmount)}
              </span>
            </div>

            {step === 'items' ? (
              <button
                type="button"
                onClick={() => setStep('details')}
                className="w-full py-3.5 px-5 rounded-xl bg-[#C84B1C] hover:bg-[#B03F15] text-sm font-semibold text-[#F5EFE6] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Continuar con los datos</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="space-y-2">
                {!isFormComplete && (
                  <p className="text-[11px] text-center text-[#A39689]">
                    Completá {missingSummary.join(', ')} para enviar tu pedido.
                  </p>
                )}
                <button
                  type="submit"
                  form="cart-checkout-form"
                  className={`w-full py-3.5 px-5 rounded-xl text-sm font-semibold text-[#F5EFE6] flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isFormComplete
                      ? 'bg-[#C84B1C] hover:bg-[#B03F15]'
                      : attemptedSubmit
                      ? 'bg-[#7A351D] hover:bg-[#8E3C20]'
                      : 'bg-[#2B221D] hover:bg-[#3A2E27] border border-[rgba(255,248,238,0.12)]'
                  }`}
                >
                  <WhatsAppLogoIcon className="w-4 h-4" />
                  <span>Enviar Pedido por WhatsApp</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
