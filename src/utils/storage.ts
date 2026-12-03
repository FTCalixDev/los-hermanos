import { AppData, CartItem, Dish, OrderModality, PaymentMethod, RestaurantConfig } from '../types';
import { DEFAULT_APP_DATA } from '../data/defaults';

const CART_KEY = 'los_hermanos_cart_v1';
const CACHE_KEY = 'los_hermanos_cloud_cache_v2';

export function loadCachedAppData(): AppData {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return DEFAULT_APP_DATA;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      config: { ...DEFAULT_APP_DATA.config, ...(parsed.config || {}) },
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories.map((c, idx) => ({
              id: c.id,
              name: c.name,
              order: typeof c.order === 'number' ? c.order : idx,
            }))
          : DEFAULT_APP_DATA.categories,
      dishes: Array.isArray(parsed.dishes) ? parsed.dishes : DEFAULT_APP_DATA.dishes,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : DEFAULT_APP_DATA.reviews,
    };
  } catch {
    return DEFAULT_APP_DATA;
  }
}

export function saveCachedAppData(data: AppData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors; cloud Firestore is source of truth
  }
}

export function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is CartItem =>
        typeof i?.dishId === 'string' && typeof i?.quantity === 'number' && i.quantity >= 1 && i.quantity <= 99
    );
  } catch {
    return [];
  }
}

export function saveCart(cart: CartItem[]) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // ignore quota issues
  }
}

export function formatUYU(amount: number): string {
  return `$U ${Math.round(amount).toLocaleString('es-UY')}`;
}

export interface LiveStatus {
  isOpen: boolean;
  shortLabel: string;
  detailLabel: string;
}

export function getUruguayLiveStatus(config: RestaurantConfig): LiveStatus {
  const now = new Date();
  const utcHours = now.getUTCHours();
  const utcMinutes = now.getUTCMinutes();
  const uyHours = (utcHours - 3 + 24) % 24;
  const totalMinutes = uyHours * 60 + utcMinutes;

  const lunchStart = 10 * 60 + 30;
  const lunchEnd = 14 * 60 + 30;
  const dinnerStart = 19 * 60 + 30;
  const dinnerEnd = 24 * 60;

  if (totalMinutes >= lunchStart && totalMinutes <= lunchEnd) {
    return {
      isOpen: true,
      shortLabel: 'Abierto',
      detailLabel: `Abierto ahora · Almuerzo ${config.lunchHours}`,
    };
  }
  if (totalMinutes >= dinnerStart && totalMinutes <= dinnerEnd) {
    return {
      isOpen: true,
      shortLabel: 'Abierto',
      detailLabel: `Abierto ahora · Cena ${config.dinnerHours}`,
    };
  }
  if (totalMinutes > lunchEnd && totalMinutes < dinnerStart) {
    return {
      isOpen: false,
      shortLabel: 'Cerrado',
      detailLabel: 'Abrimos a las 19:30 hs',
    };
  }
  return {
    isOpen: false,
    shortLabel: 'Cerrado',
    detailLabel: 'Abrimos a las 10:30 hs',
  };
}

export function cleanWhatsAppNumber(raw: string): string {
  return raw.replace(/\D/g, '') || '59894764118';
}

/**
 * Direct WhatsApp chat link WITHOUT any pre-filled / automatic text message.
 */
export function buildDirectWhatsAppUrl(rawNumber: string): string {
  return `https://wa.me/${cleanWhatsAppNumber(rawNumber)}`;
}

export function buildOrderWhatsAppUrl(params: {
  config: RestaurantConfig;
  items: { dish: Dish; quantity: number }[];
  modality: OrderModality;
  customerName: string;
  address: string;
  phone: string;
  tableNumber: string;
  paymentMethod: PaymentMethod;
  note: string;
}): string {
  const total = params.items.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  const lines: string[] = [
    `Hola ${params.config.name}, quiero realizar el siguiente pedido:`,
    '',
    `Modalidad: ${params.modality}`,
    `Nombre: ${params.customerName.trim()}`,
  ];

  if (params.modality === 'Delivery') {
    lines.push(`Teléfono: ${params.phone.trim()}`);
    lines.push(`Ubicación / Dirección: ${params.address.trim()}`);
  } else {
    lines.push(`Mesa: ${params.tableNumber.trim()}`);
  }

  lines.push(`Método de pago: ${params.paymentMethod}`);
  lines.push('', 'Detalle del pedido:');

  params.items.forEach(({ dish, quantity }) => {
    lines.push(`- x${quantity} ${dish.name} (${formatUYU(dish.price * quantity)})`);
  });

  if (params.note.trim()) {
    lines.push('', `Nota: ${params.note.trim()}`);
  }

  lines.push('', `TOTAL FINAL: ${formatUYU(total)}`);
  lines.push('Muchas gracias.');

  const waPhone = cleanWhatsAppNumber(params.config.whatsapp);
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildReservationWhatsAppUrl(params: {
  config: RestaurantConfig;
  name: string;
  guests: string;
  day: string;
  shift: string;
  preference: string;
}): string {
  const lines = [
    `Hola ${params.config.name}, quisiera reservar una mesa:`,
    '',
    `Nombre: ${params.name.trim() || 'Cliente'}`,
    `Comensales: ${params.guests}`,
    `Día: ${params.day}`,
    `Turno: ${params.shift}`,
    `Preferencia: ${params.preference}`,
    '',
    'Muchas gracias.',
  ];
  const phone = cleanWhatsAppNumber(params.config.whatsapp);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/**
 * Compresses an uploaded image file via HTML5 canvas so it safely fits within
 * Firestore's 250,000-char blueprint limit and syncs rapidly across devices.
 */
export function compressImageFile(file: File, maxWidth = 640, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const renderAt = (targetMaxW: number, q: number): string => {
          const ratio = img.width > targetMaxW ? targetMaxW / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * ratio));
          const targetH = Math.max(1, Math.round(img.height * ratio));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            throw new Error('Error al preparar el compresor de imagen.');
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, targetW, targetH);

          let compressed = canvas.toDataURL('image/webp', q);
          if (!compressed.startsWith('data:image/webp')) {
            compressed = canvas.toDataURL('image/jpeg', q);
          }
          return compressed;
        };

        try {
          let result = renderAt(maxWidth, quality);
          if (result.length > 220000) {
            result = renderAt(480, 0.62);
          }
          if (result.length > 235000) {
            result = renderAt(380, 0.52);
          }
          if (result.length > 245000) {
            reject(new Error('La imagen sigue siendo muy pesada. Probá con otra foto más liviana.'));
            return;
          }
          resolve(result);
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
