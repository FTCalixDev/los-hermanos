import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AppData, Category, Dish, RestaurantConfig, Review } from '../types';
import { DEFAULT_APP_DATA } from '../data/defaults';

const PASSCODE_SALT = 'los-hermanos-sgp-admin-pbkdf2-v1';
const PBKDF2_ITERATIONS = 100000;

function isPermissionDenied(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code || '';
  const msg = (err as { message?: string }).message || '';
  return code === 'permission-denied' || msg.includes('PERMISSION_DENIED') || msg.includes('Missing or insufficient permissions');
}

function makeAuthError(message: string, status = 401): Error & { status?: number } {
  const err = new Error(message) as Error & { status?: number };
  err.status = status;
  return err;
}

/**
 * Derives a 64-char lowercase hex digest using Web Crypto PBKDF2-SHA256.
 * Works natively in every HTTPS origin (Cloudflare Workers/Pages, AI Studio, localhost).
 */
export async function hashAdminPasscode(password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Tu navegador requiere una conexión segura (HTTPS) para proteger la contraseña.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(PASSCODE_SALT),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value.trim() : fallback;
  return s.slice(0, maxLen);
}

export function sanitizeDocId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 100);
  if (cleaned.length >= 1) return cleaned;
  return `${prefix}-${Date.now()}`;
}

function buildConfigPayload(config: RestaurantConfig) {
  return {
    name: clampString(config.name, 120, DEFAULT_APP_DATA.config.name) || 'Los Hermanos',
    heroTitle:
      clampString(config.heroTitle, 200, DEFAULT_APP_DATA.config.heroTitle).replace(/\.+$/, '') ||
      DEFAULT_APP_DATA.config.heroTitle,
    heroSubtitle: clampString(config.heroSubtitle, 300),
    whatsapp: clampString(config.whatsapp, 25, DEFAULT_APP_DATA.config.whatsapp) || '59894764118',
    whatsappDisplay:
      clampString(config.whatsappDisplay, 30, DEFAULT_APP_DATA.config.whatsappDisplay) || '094 764 118',
    altPhone: clampString(config.altPhone, 30),
    address: clampString(config.address, 160, DEFAULT_APP_DATA.config.address) || 'Gral. José Gervasio Artigas 125',
    city: clampString(config.city, 160, DEFAULT_APP_DATA.config.city) || 'San Gregorio de Polanco, Tacuarembó',
    lunchHours: clampString(config.lunchHours, 40, DEFAULT_APP_DATA.config.lunchHours) || '10:30 – 14:30',
    dinnerHours: clampString(config.dinnerHours, 40, DEFAULT_APP_DATA.config.dinnerHours) || '19:30 – 00:00',
    googleMapsUrl: clampString(config.googleMapsUrl, 500),
    googleMapsEmbedUrl: clampString(config.googleMapsEmbedUrl, 500),
    googleReviewUrl: clampString(config.googleReviewUrl, 500),
    googleRating: clampString(config.googleRating, 10, '4.4') || '4.4',
    googleReviewCount: Math.max(0, Math.min(100000, Math.round(Number(config.googleReviewCount) || 0))),
    instagramHandle: clampString(config.instagramHandle, 60),
    instagramUrl: clampString(config.instagramUrl, 300),
    updatedAt: serverTimestamp(),
  };
}

function buildCategoryPayload(cat: Category, fallbackOrder = 0) {
  return {
    name: clampString(cat.name, 80) || 'Sin nombre',
    order: Math.max(0, Math.min(1000, Math.round(Number(cat.order ?? fallbackOrder) || 0))),
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
}

function buildDishPayload(dish: Dish) {
  return {
    categoryId: sanitizeDocId(dish.categoryId, 'cat'),
    name: clampString(dish.name, 120) || 'Plato sin nombre',
    description: clampString(dish.description, 400),
    price: Math.max(0, Math.min(1000000, Math.round(Number(dish.price) || 0))),
    image: typeof dish.image === 'string' ? dish.image.slice(0, 250000) : '',
    featured: Boolean(dish.featured),
    outOfStock: Boolean(dish.outOfStock),
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
}

function buildReviewPayload(review: Review) {
  return {
    author: clampString(review.author, 100) || 'Cliente verificado',
    origin: clampString(review.origin, 100),
    rating: Math.max(1, Math.min(5, Number(review.rating) || 5)),
    quote: clampString(review.quote, 600) || 'Excelente atención y parrilla.',
    ordered: clampString(review.ordered, 150),
    isPublic: true,
    updatedAt: serverTimestamp(),
  };
}

function mapConfigDoc(d: Record<string, unknown>): RestaurantConfig {
  return {
    ...DEFAULT_APP_DATA.config,
    name: typeof d.name === 'string' ? d.name : DEFAULT_APP_DATA.config.name,
    heroTitle:
      typeof d.heroTitle === 'string'
        ? d.heroTitle.replace(/\.+$/, '')
        : DEFAULT_APP_DATA.config.heroTitle,
    heroSubtitle:
      typeof d.heroSubtitle === 'string' ? d.heroSubtitle : DEFAULT_APP_DATA.config.heroSubtitle,
    whatsapp: typeof d.whatsapp === 'string' ? d.whatsapp : DEFAULT_APP_DATA.config.whatsapp,
    whatsappDisplay:
      typeof d.whatsappDisplay === 'string'
        ? d.whatsappDisplay
        : DEFAULT_APP_DATA.config.whatsappDisplay,
    altPhone: typeof d.altPhone === 'string' ? d.altPhone : DEFAULT_APP_DATA.config.altPhone,
    address: typeof d.address === 'string' ? d.address : DEFAULT_APP_DATA.config.address,
    city: typeof d.city === 'string' ? d.city : DEFAULT_APP_DATA.config.city,
    lunchHours: typeof d.lunchHours === 'string' ? d.lunchHours : DEFAULT_APP_DATA.config.lunchHours,
    dinnerHours: typeof d.dinnerHours === 'string' ? d.dinnerHours : DEFAULT_APP_DATA.config.dinnerHours,
    googleMapsUrl:
      typeof d.googleMapsUrl === 'string' ? d.googleMapsUrl : DEFAULT_APP_DATA.config.googleMapsUrl,
    googleMapsEmbedUrl:
      typeof d.googleMapsEmbedUrl === 'string'
        ? d.googleMapsEmbedUrl
        : DEFAULT_APP_DATA.config.googleMapsEmbedUrl,
    googleReviewUrl:
      typeof d.googleReviewUrl === 'string'
        ? d.googleReviewUrl
        : DEFAULT_APP_DATA.config.googleReviewUrl,
    googleRating:
      typeof d.googleRating === 'string' ? d.googleRating : DEFAULT_APP_DATA.config.googleRating,
    googleReviewCount:
      typeof d.googleReviewCount === 'number'
        ? d.googleReviewCount
        : DEFAULT_APP_DATA.config.googleReviewCount,
    instagramHandle:
      typeof d.instagramHandle === 'string'
        ? d.instagramHandle
        : DEFAULT_APP_DATA.config.instagramHandle,
    instagramUrl:
      typeof d.instagramUrl === 'string' ? d.instagramUrl : DEFAULT_APP_DATA.config.instagramUrl,
  };
}

function attachGate(batch: ReturnType<typeof writeBatch>, passHash: string) {
  batch.set(doc(db, 'admin_security', 'gate'), {
    proofHash: passHash,
    updatedAt: serverTimestamp(),
  });
}

// --- SINGLE-PASSWORD ADMIN AUTH (CLOUD FIRESTORE CRYPTOGRAPHIC GATE) ---

export async function fetchAdminStatusFromCloud(): Promise<{ configured: boolean; envManaged: boolean }> {
  try {
    const snap = await getDocFromServer(doc(db, 'admin_security', 'status'));
    return {
      configured: snap.exists() && snap.data()?.configured === true,
      envManaged: false,
    };
  } catch (error) {
    // Fallback to normal getDoc if temporarily offline/retrying
    try {
      const snap = await getDoc(doc(db, 'admin_security', 'status'));
      return {
        configured: snap.exists() && snap.data()?.configured === true,
        envManaged: false,
      };
    } catch {
      handleFirestoreError(error, OperationType.GET, 'admin_security/status');
    }
  }
}

export async function setupInitialAdminPasswordInCloud(
  password: string
): Promise<{ token: string; envManaged: boolean }> {
  if (password.length < 4 || password.length > 128) {
    throw new Error('La contraseña debe tener entre 4 y 128 caracteres.');
  }
  const passHash = await hashAdminPasscode(password);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'admin_security', 'vault'), {
      passHash,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admin_security', 'status'), {
      configured: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('La contraseña de administrador ya fue configurada anteriormente.', 409);
    }
    handleFirestoreError(error, OperationType.CREATE, 'admin_security/vault');
  }

  await ensureCloudSeededIfEmpty(DEFAULT_APP_DATA, passHash);
  return { token: passHash, envManaged: false };
}

export async function loginAdminWithPasswordInCloud(
  password: string
): Promise<{ token: string; envManaged: boolean }> {
  if (!password) {
    throw new Error('Ingresá la contraseña.');
  }
  const proofHash = await hashAdminPasscode(password);
  try {
    await setDoc(doc(db, 'admin_security', 'gate'), {
      proofHash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Contraseña incorrecta.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, 'admin_security/gate');
  }

  await ensureCloudSeededIfEmpty(DEFAULT_APP_DATA, proofHash);
  return { token: proofHash, envManaged: false };
}

export async function changeAdminPasswordInCloud(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; token: string }> {
  if (!currentPassword) {
    throw new Error('Ingresá tu contraseña actual.');
  }
  if (newPassword.length < 4 || newPassword.length > 128) {
    throw new Error('La nueva contraseña debe tener entre 4 y 128 caracteres.');
  }
  const currentHash = await hashAdminPasscode(currentPassword);
  const newHash = await hashAdminPasscode(newPassword);

  try {
    const batch = writeBatch(db);
    attachGate(batch, currentHash);
    batch.update(doc(db, 'admin_security', 'vault'), {
      passHash: newHash,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, token: newHash };
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('La contraseña actual es incorrecta.', 401);
    }
    handleFirestoreError(error, OperationType.UPDATE, 'admin_security/vault');
  }
}

// --- PUBLIC READ & REAL-TIME CROSS-DEVICE SYNC ---

export async function fetchRestaurantDataFromCloud(): Promise<AppData> {
  try {
    const [configSnap, catsSnap, dishesSnap, reviewsSnap] = await Promise.all([
      getDoc(doc(db, 'restaurant', 'config')),
      getDocs(query(collection(db, 'categories'), where('isPublic', '==', true))),
      getDocs(query(collection(db, 'dishes'), where('isPublic', '==', true))),
      getDocs(query(collection(db, 'reviews'), where('isPublic', '==', true))),
    ]);

    const isSeeded = configSnap.exists() || !catsSnap.empty;
    if (!isSeeded) {
      return DEFAULT_APP_DATA;
    }

    const config = configSnap.exists()
      ? mapConfigDoc(configSnap.data())
      : DEFAULT_APP_DATA.config;

    const categories: Category[] = catsSnap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: typeof d.name === 'string' ? d.name : 'Sin nombre',
          order: typeof d.order === 'number' ? d.order : 0,
        };
      })
      .sort((a, b) => a.order - b.order);

    const dishes: Dish[] = dishesSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        categoryId: typeof d.categoryId === 'string' ? d.categoryId : '',
        name: typeof d.name === 'string' ? d.name : '',
        description: typeof d.description === 'string' ? d.description : '',
        price: typeof d.price === 'number' ? d.price : 0,
        image: typeof d.image === 'string' ? d.image : '',
        featured: Boolean(d.featured),
        outOfStock: Boolean(d.outOfStock),
      };
    });

    const reviews: Review[] = reviewsSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        author: typeof d.author === 'string' ? d.author : 'Cliente verificado',
        origin: typeof d.origin === 'string' ? d.origin : '',
        rating: typeof d.rating === 'number' ? d.rating : 5,
        quote: typeof d.quote === 'string' ? d.quote : '',
        ordered: typeof d.ordered === 'string' ? d.ordered : '',
      };
    });

    return {
      config,
      categories: categories.length > 0 ? categories : DEFAULT_APP_DATA.categories,
      dishes,
      reviews,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'restaurant/config');
  }
}

export function subscribeToRestaurantDataFromCloud(
  onData: (data: AppData) => void,
  onError?: (err: Error) => void
): () => void {
  let hasCloudConfig = false;
  let hasCloudCats = false;
  let latestConfig: RestaurantConfig = DEFAULT_APP_DATA.config;
  let latestCategories: Category[] = DEFAULT_APP_DATA.categories;
  let latestDishes: Dish[] = DEFAULT_APP_DATA.dishes;
  let latestReviews: Review[] = DEFAULT_APP_DATA.reviews;
  let loadedParts = { config: false, cats: false, dishes: false, reviews: false };

  const emitIfReady = () => {
    if (!loadedParts.config || !loadedParts.cats || !loadedParts.dishes || !loadedParts.reviews) {
      return;
    }
    const isSeeded = hasCloudConfig || hasCloudCats;
    if (!isSeeded) {
      onData(DEFAULT_APP_DATA);
      return;
    }
    onData({
      config: latestConfig,
      categories: latestCategories.length > 0 ? latestCategories : DEFAULT_APP_DATA.categories,
      dishes: latestDishes,
      reviews: latestReviews,
    });
  };

  const unsubs: (() => void)[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'restaurant', 'config'),
      (snap) => {
        loadedParts.config = true;
        if (snap.exists()) {
          hasCloudConfig = true;
          latestConfig = mapConfigDoc(snap.data());
        } else {
          hasCloudConfig = false;
          latestConfig = DEFAULT_APP_DATA.config;
        }
        emitIfReady();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, 'restaurant/config');
        } catch (err) {
          onError?.(err as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'categories'), where('isPublic', '==', true)),
      (snap) => {
        loadedParts.cats = true;
        hasCloudCats = !snap.empty;
        latestCategories = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: typeof d.name === 'string' ? d.name : 'Sin nombre',
              order: typeof d.order === 'number' ? d.order : 0,
            };
          })
          .sort((a, b) => a.order - b.order);
        emitIfReady();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'categories');
        } catch (err) {
          onError?.(err as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'dishes'), where('isPublic', '==', true)),
      (snap) => {
        loadedParts.dishes = true;
        latestDishes = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            categoryId: typeof d.categoryId === 'string' ? d.categoryId : '',
            name: typeof d.name === 'string' ? d.name : '',
            description: typeof d.description === 'string' ? d.description : '',
            price: typeof d.price === 'number' ? d.price : 0,
            image: typeof d.image === 'string' ? d.image : '',
            featured: Boolean(d.featured),
            outOfStock: Boolean(d.outOfStock),
          };
        });
        emitIfReady();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'dishes');
        } catch (err) {
          onError?.(err as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'reviews'), where('isPublic', '==', true)),
      (snap) => {
        loadedParts.reviews = true;
        latestReviews = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            author: typeof d.author === 'string' ? d.author : 'Cliente verificado',
            origin: typeof d.origin === 'string' ? d.origin : '',
            rating: typeof d.rating === 'number' ? d.rating : 5,
            quote: typeof d.quote === 'string' ? d.quote : '',
            ordered: typeof d.ordered === 'string' ? d.ordered : '',
          };
        });
        emitIfReady();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'reviews');
        } catch (err) {
          onError?.(err as Error);
        }
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

// --- ATOMIC GATE-AUTHENTICATED ADMIN WRITES ---

export async function saveConfigToCloud(passHash: string, config: RestaurantConfig): Promise<AppData> {
  const path = 'restaurant/config';
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);
    batch.set(doc(db, 'restaurant', 'config'), buildConfigPayload(config));
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCategoryToCloud(passHash: string, category: Category): Promise<AppData> {
  const id = sanitizeDocId(category.id, 'cat');
  const path = `categories/${id}`;
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);
    batch.set(doc(db, 'categories', id), buildCategoryPayload(category, category.order));
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCategoriesOrderToCloud(
  passHash: string,
  categories: Category[]
): Promise<AppData> {
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);
    categories.forEach((cat, idx) => {
      const id = sanitizeDocId(cat.id, 'cat');
      batch.set(doc(db, 'categories', id), buildCategoryPayload({ ...cat, order: idx }, idx));
    });
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function deleteCategoryFromCloud(passHash: string, catId: string): Promise<AppData> {
  const cleanCatId = sanitizeDocId(catId, 'cat');
  try {
    const current = await fetchRestaurantDataFromCloud();
    if (current.categories.length <= 1) {
      throw new Error('Debe quedar al menos una categoría activa.');
    }
    const remaining = current.categories.filter((c) => c.id !== cleanCatId);
    const fallbackCatId = sanitizeDocId(remaining[0].id, 'cat');
    const affectedDishes = current.dishes.filter((d) => d.categoryId === cleanCatId);

    const batch = writeBatch(db);
    attachGate(batch, passHash);
    affectedDishes.forEach((dish) => {
      const dishId = sanitizeDocId(dish.id, 'dish');
      batch.set(doc(db, 'dishes', dishId), buildDishPayload({ ...dish, categoryId: fallbackCatId }));
    });
    batch.delete(doc(db, 'categories', cleanCatId));
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    if (error instanceof Error && error.message.includes('categoría')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, `categories/${cleanCatId}`);
  }
}

export async function saveDishToCloud(passHash: string, dish: Dish): Promise<AppData> {
  const id = sanitizeDocId(dish.id, 'dish');
  const path = `dishes/${id}`;
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);
    batch.set(doc(db, 'dishes', id), buildDishPayload(dish));
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDishFromCloud(passHash: string, dishId: string): Promise<AppData> {
  const id = sanitizeDocId(dishId, 'dish');
  const path = `dishes/${id}`;
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);
    batch.delete(doc(db, 'dishes', id));
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveReviewToCloud(passHash: string, review: Review): Promise<AppData> {
  const id = sanitizeDocId(review.id, 'rev');
  const path = `reviews/${id}`;
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);
    batch.set(doc(db, 'reviews', id), buildReviewPayload(review));
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteReviewFromCloud(passHash: string, reviewId: string): Promise<AppData> {
  const id = sanitizeDocId(reviewId, 'rev');
  const path = `reviews/${id}`;
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);
    batch.delete(doc(db, 'reviews', id));
    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function replaceAllCloudData(
  passHash: string,
  data: AppData,
  clearExisting: boolean
): Promise<AppData> {
  try {
    const batch = writeBatch(db);
    attachGate(batch, passHash);

    if (clearExisting) {
      const [existingCats, existingDishes, existingReviews] = await Promise.all([
        getDocs(query(collection(db, 'categories'), where('isPublic', '==', true))),
        getDocs(query(collection(db, 'dishes'), where('isPublic', '==', true))),
        getDocs(query(collection(db, 'reviews'), where('isPublic', '==', true))),
      ]);
      existingDishes.forEach((d) => batch.delete(d.ref));
      existingCats.forEach((d) => batch.delete(d.ref));
      existingReviews.forEach((d) => batch.delete(d.ref));
    }

    batch.set(doc(db, 'restaurant', 'config'), buildConfigPayload(data.config));

    const validCategoryIds = new Set<string>();
    const normalizedCategories =
      data.categories.length > 0 ? data.categories : DEFAULT_APP_DATA.categories;

    normalizedCategories.forEach((cat, idx) => {
      const id = sanitizeDocId(cat.id, `cat-${idx}`);
      validCategoryIds.add(id);
      batch.set(doc(db, 'categories', id), buildCategoryPayload({ ...cat, order: idx }, idx));
    });

    const firstCatId = Array.from(validCategoryIds)[0];

    data.dishes.forEach((dish, idx) => {
      const id = sanitizeDocId(dish.id, `dish-${idx}`);
      const candidateCat = sanitizeDocId(dish.categoryId, 'cat');
      const categoryId = validCategoryIds.has(candidateCat) ? candidateCat : firstCatId;
      batch.set(doc(db, 'dishes', id), buildDishPayload({ ...dish, categoryId }));
    });

    data.reviews.forEach((rev, idx) => {
      const id = sanitizeDocId(rev.id, `rev-${idx}`);
      batch.set(doc(db, 'reviews', id), buildReviewPayload(rev));
    });

    await batch.commit();
    return fetchRestaurantDataFromCloud();
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Tu sesión venció o la contraseña cambió. Volvé a ingresar.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, 'restaurant/seed');
  }
}

export async function ensureCloudSeededIfEmpty(seedData: AppData, passHash: string): Promise<boolean> {
  try {
    const [configSnap, catSnap] = await Promise.all([
      getDoc(doc(db, 'restaurant', 'config')),
      getDocs(query(collection(db, 'categories'), where('isPublic', '==', true))),
    ]);
    if (!configSnap.exists() || catSnap.empty) {
      await replaceAllCloudData(passHash, seedData, false);
      return true;
    }
    return false;
  } catch (error) {
    if (isPermissionDenied(error)) {
      throw makeAuthError('Contraseña incorrecta.', 401);
    }
    handleFirestoreError(error, OperationType.WRITE, 'restaurant/config');
  }
}
