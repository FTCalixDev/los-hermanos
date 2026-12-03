import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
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

export const BOOTSTRAPPED_ADMIN_EMAIL = 'calixdev.uy@gmail.com';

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
    heroTitle: clampString(config.heroTitle, 200, DEFAULT_APP_DATA.config.heroTitle) || 'Los Hermanos',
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

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

export interface CloudSyncCallbacks {
  onConfig: (config: RestaurantConfig | null) => void;
  onCategories: (categories: Category[]) => void;
  onDishes: (dishes: Dish[]) => void;
  onReviews: (reviews: Review[]) => void;
  onError?: (err: Error) => void;
}

export function subscribeToRestaurantData(callbacks: CloudSyncCallbacks): () => void {
  const unsubs: (() => void)[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'restaurant', 'config'),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onConfig(null);
          return;
        }
        const d = snap.data();
        callbacks.onConfig({
          ...DEFAULT_APP_DATA.config,
          name: typeof d.name === 'string' ? d.name : DEFAULT_APP_DATA.config.name,
          heroTitle: typeof d.heroTitle === 'string' ? d.heroTitle : DEFAULT_APP_DATA.config.heroTitle,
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
          lunchHours:
            typeof d.lunchHours === 'string' ? d.lunchHours : DEFAULT_APP_DATA.config.lunchHours,
          dinnerHours:
            typeof d.dinnerHours === 'string' ? d.dinnerHours : DEFAULT_APP_DATA.config.dinnerHours,
          googleMapsUrl:
            typeof d.googleMapsUrl === 'string'
              ? d.googleMapsUrl
              : DEFAULT_APP_DATA.config.googleMapsUrl,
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
            typeof d.instagramUrl === 'string'
              ? d.instagramUrl
              : DEFAULT_APP_DATA.config.instagramUrl,
        });
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, 'restaurant/config');
        } catch (err) {
          callbacks.onError?.(err as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'categories'), where('isPublic', '==', true)),
      (snap) => {
        const list: Category[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: typeof d.name === 'string' ? d.name : 'Sin nombre',
              order: typeof d.order === 'number' ? d.order : 0,
            };
          })
          .sort((a, b) => a.order - b.order);
        callbacks.onCategories(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'categories');
        } catch (err) {
          callbacks.onError?.(err as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'dishes'), where('isPublic', '==', true)),
      (snap) => {
        const list: Dish[] = snap.docs.map((docSnap) => {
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
        callbacks.onDishes(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'dishes');
        } catch (err) {
          callbacks.onError?.(err as Error);
        }
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'reviews'), where('isPublic', '==', true)),
      (snap) => {
        const list: Review[] = snap.docs.map((docSnap) => {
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
        callbacks.onReviews(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'reviews');
        } catch (err) {
          callbacks.onError?.(err as Error);
        }
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function saveConfigToCloud(config: RestaurantConfig): Promise<void> {
  const path = 'restaurant/config';
  try {
    await setDoc(doc(db, 'restaurant', 'config'), buildConfigPayload(config));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCategoryToCloud(category: Category): Promise<void> {
  const id = sanitizeDocId(category.id, 'cat');
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), buildCategoryPayload(category, category.order));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCategoriesOrderToCloud(categories: Category[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    categories.forEach((cat, idx) => {
      const id = sanitizeDocId(cat.id, 'cat');
      batch.set(doc(db, 'categories', id), buildCategoryPayload({ ...cat, order: idx }, idx));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function deleteCategoryFromCloud(
  catId: string,
  fallbackCatId: string,
  affectedDishes: Dish[]
): Promise<void> {
  const cleanCatId = sanitizeDocId(catId, 'cat');
  const cleanFallback = sanitizeDocId(fallbackCatId, 'cat');
  try {
    const batch = writeBatch(db);
    affectedDishes.forEach((dish) => {
      const dishId = sanitizeDocId(dish.id, 'dish');
      batch.set(doc(db, 'dishes', dishId), buildDishPayload({ ...dish, categoryId: cleanFallback }));
    });
    batch.delete(doc(db, 'categories', cleanCatId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${cleanCatId}`);
  }
}

export async function saveDishToCloud(dish: Dish): Promise<void> {
  const id = sanitizeDocId(dish.id, 'dish');
  const path = `dishes/${id}`;
  try {
    await setDoc(doc(db, 'dishes', id), buildDishPayload(dish));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDishFromCloud(dishId: string): Promise<void> {
  const id = sanitizeDocId(dishId, 'dish');
  const path = `dishes/${id}`;
  try {
    await deleteDoc(doc(db, 'dishes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveReviewToCloud(review: Review): Promise<void> {
  const id = sanitizeDocId(review.id, 'rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), buildReviewPayload(review));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteReviewFromCloud(reviewId: string): Promise<void> {
  const id = sanitizeDocId(reviewId, 'rev');
  const path = `reviews/${id}`;
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Seeds or completely replaces the Firestore restaurant dataset in atomic batches
 * (used when initializing an empty cloud DB, restoring defaults, or importing a JSON backup).
 */
export async function replaceAllCloudData(data: AppData, clearExisting: boolean): Promise<void> {
  try {
    const batch = writeBatch(db);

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
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'restaurant/seed');
  }
}

export async function ensureCloudSeededIfEmpty(seedData: AppData): Promise<boolean> {
  try {
    const [configSnap, catSnap] = await Promise.all([
      getDoc(doc(db, 'restaurant', 'config')),
      getDocs(query(collection(db, 'categories'), where('isPublic', '==', true))),
    ]);
    if (!configSnap.exists() || catSnap.empty) {
      await replaceAllCloudData(seedData, false);
      return true;
    }
    return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'restaurant/config');
  }
}
