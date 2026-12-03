export type PageRoute = 'inicio' | 'carta' | 'resenas' | 'ubicacion' | 'admin';

export type OrderModality = 'Delivery' | 'Consumo en mesa';

export type PaymentMethod = 'Efectivo' | 'Tarjeta' | 'Transferencia';

export interface RestaurantConfig {
  name: string;
  heroTitle: string;
  heroSubtitle: string;
  whatsapp: string;
  whatsappDisplay: string;
  altPhone: string;
  address: string;
  city: string;
  lunchHours: string;
  dinnerHours: string;
  googleMapsUrl: string;
  googleMapsEmbedUrl: string;
  googleReviewUrl: string;
  googleRating: string;
  googleReviewCount: number;
  instagramHandle: string;
  instagramUrl: string;
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface Dish {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  ingredients?: string[];
  price: number;
  image: string; // "sample:<key>", data:image/(webp|jpeg|png);base64,..., or https://...
  featured: boolean;
  outOfStock: boolean;
}

export interface Review {
  id: string;
  author: string;
  origin: string;
  rating: number;
  quote: string;
  ordered: string;
}

export interface CartItem {
  dishId: string;
  quantity: number;
}

export interface AppData {
  version?: number;
  config: RestaurantConfig;
  categories: Category[];
  dishes: Dish[];
  reviews: Review[];
}
