import React from 'react';
import { ArrowRight, Flame, Minus, Plus } from 'lucide-react';
import { CartItem, Dish, PageRoute, RestaurantConfig } from '../types';
import { buildDirectWhatsAppUrl, formatUYU, LiveStatus } from '../utils/storage';
import {
  DishImage,
  InstagramLogoIcon,
  SAMPLE_PHOTO_LIST,
  SAMPLE_PHOTOS,
  SamplePhoto,
  SamplePhotoSpec,
  WhatsAppLogoIcon,
} from './LosHermanosEmblem';

const HERO_VIDEO_SRC =
  './assets/aistudio/Restaurant_hero_video_featuring___c86363a0_81bba7e9.mp4';

interface HomeViewProps {
  config: RestaurantConfig;
  dishes: Dish[];
  cart: CartItem[];
  liveStatus: LiveStatus;
  onNavigate: (route: PageRoute) => void;
  onAddToCart: (dishId: string) => void;
  onSetQuantity: (dishId: string, qty: number) => void;
  onOpenLightbox: (photo: SamplePhotoSpec) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  config,
  dishes,
  cart,
  liveStatus,
  onNavigate,
  onAddToCart,
  onSetQuantity,
  onOpenLightbox,
}) => {
  const featuredDishes = React.useMemo(() => {
    const featured = dishes.filter((d) => d.featured && !d.outOfStock);
    if (featured.length >= 3) return featured.slice(0, 3);
    const others = dishes.filter((d) => !d.featured && !d.outOfStock);
    return [...featured, ...others].slice(0, 3);
  }, [dishes]);

  const getQty = (dishId: string) => cart.find((c) => c.dishId === dishId)?.quantity || 0;

  const directWhatsAppHref = buildDirectWhatsAppUrl(config.whatsapp);

  return (
    <div className="animate-page-enter">
      {/* Full-Bleed Cinematic Video Hero with Smoked Glass Frosted Boxes */}
      <section className="relative overflow-hidden bg-[#14100E] border-b border-[rgba(255,248,238,0.08)] min-h-[540px] sm:min-h-[600px] lg:min-h-[660px] flex items-center">
        {/* 15-second Parrilla Background Video */}
        <video
          src={HERO_VIDEO_SRC}
          poster={SAMPLE_PHOTOS.parrilla_fuego_lena.src}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01] pointer-events-none"
        />

        {/* Measured directional scrim to preserve vivid fire/food on the right & contrast on the left */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#120E0C]/78 via-[#120E0C]/38 to-[#120E0C]/20 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#14100E]/75 via-transparent to-[#14100E]/35 pointer-events-none"
        />

        {/* Foreground Editorial Frosted-Blur Stack */}
        <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-16 lg:py-20">
          <div className="max-w-[540px] lg:max-w-[580px] space-y-4">
            {/* Live status smoked-glass box (no reviews, no duplicated logo) */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#14100E]/58 backdrop-blur-md border border-[rgba(255,248,238,0.18)] text-xs text-[#F5EFE6] font-medium tabular-nums shadow-[0_6px_20px_rgba(0,0,0,0.22)]">
              <Flame
                className={`w-3.5 h-3.5 shrink-0 ${
                  liveStatus.isOpen ? 'text-[#C84B1C]' : 'text-[#C99A45]'
                }`}
                strokeWidth={1.8}
              />
              <span>{liveStatus.detailLabel}</span>
            </div>

            {/* Rounded Frosted-Blur Box for Brand Eyebrow & Main H1 Title */}
            <div className="rounded-2xl bg-[#14100E]/52 backdrop-blur-xl border border-[rgba(255,248,238,0.18)] p-6 sm:p-7 shadow-[0_16px_44px_rgba(0,0,0,0.32)]">
              <p className="text-xs sm:text-[13px] text-[#C99A45] font-medium tracking-[0.06em] mb-2.5">
                San Gregorio de Polanco · Restaurante y Parrillada
              </p>
              <h1
                className="font-display font-semibold text-[#F5EFE6] tracking-tight leading-[1.07]"
                style={{ fontSize: 'clamp(2.1rem, 4vw, 3.45rem)', textWrap: 'balance' }}
              >
                {config.heroTitle.replace(/\.+$/, '')}
              </h1>
            </div>

            {/* Rounded Frosted-Blur Box for Subtitle, Address & Hours */}
            <div className="rounded-2xl bg-[#14100E]/56 backdrop-blur-xl border border-[rgba(255,248,238,0.16)] px-5 py-4 max-w-[510px] shadow-[0_12px_32px_rgba(0,0,0,0.26)]">
              <p className="text-sm sm:text-[15px] text-[#F5EFE6]/92 leading-relaxed">
                {config.heroSubtitle}
              </p>
              <div className="mt-3 pt-2.5 border-t border-[rgba(255,248,238,0.12)] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D6CBC0] tabular-nums">
                <span>{config.address}</span>
                <span aria-hidden="true">·</span>
                <span>Mediodía {config.lunchHours}</span>
                <span aria-hidden="true">·</span>
                <span>Noche {config.dinnerHours}</span>
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('carta')}
                className="px-6 py-3.5 rounded-xl bg-[#C84B1C] hover:bg-[#B03F15] text-sm font-semibold text-[#F5EFE6] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-[0_10px_28px_rgba(20,16,14,0.38)]"
              >
                <span>Ver La Carta</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('ubicacion')}
                className="px-5 py-3.5 rounded-xl bg-[#14100E]/60 hover:bg-[#14100E]/80 backdrop-blur-md border border-[rgba(255,248,238,0.22)] text-sm font-medium text-[#F5EFE6] transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
              >
                Reservar Mesa
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir chat directo de WhatsApp"
                  title="WhatsApp directo"
                  className="w-12 h-12 rounded-xl bg-[#14100E]/60 hover:bg-[#14100E]/82 backdrop-blur-md border border-[rgba(255,248,238,0.22)] hover:border-[#C99A45]/60 text-[#F5EFE6] inline-flex items-center justify-center transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
                >
                  <WhatsAppLogoIcon className="w-5 h-5" />
                </a>
                <a
                  href={config.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir Instagram oficial"
                  title={config.instagramHandle}
                  className="w-12 h-12 rounded-xl bg-[#14100E]/60 hover:bg-[#14100E]/82 backdrop-blur-md border border-[rgba(255,248,238,0.22)] hover:border-[#C99A45]/60 text-[#F5EFE6] inline-flex items-center justify-center transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
                >
                  <InstagramLogoIcon className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured 3 Dishes on Warm Bone Paper (#F5EFE6) */}
      <section className="bg-[#F5EFE6] text-[#1F1916] border-b border-[#E3D9CB]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1916] tracking-tight">
                Elegidos de la casa
              </h2>
              <p className="text-sm text-[#6B5F55] mt-1">
                Porciones pensadas para compartir en el salón, la terraza o pedir a domicilio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('carta')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C84B1C] hover:text-[#9E3913] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <span>Ver carta completa</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredDishes.map((dish) => {
              const qty = getQty(dish.id);
              return (
                <article
                  key={dish.id}
                  className="group bg-[#EFE7DB] border border-[#DFD4C4] rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <DishImage image={dish.image} alt={dish.name} className="w-full h-full" />
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <h3 className="font-display text-lg font-semibold text-[#1F1916] leading-snug">
                          {dish.name}
                        </h3>
                        <span className="font-semibold text-sm text-[#9A6E1E] tabular-nums whitespace-nowrap shrink-0">
                          {formatUYU(dish.price)}
                        </span>
                      </div>
                      <p className="text-sm text-[#5C5147] leading-relaxed line-clamp-2">
                        {dish.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-1">
                    {qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(dish.id)}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#1F1916] hover:bg-[#C84B1C] text-xs font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Agregar al pedido</span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between rounded-lg bg-[#1F1916] text-[#F5EFE6] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => onSetQuantity(dish.id, qty - 1)}
                          aria-label="Restar"
                          className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-semibold tabular-nums">
                          {qty} en el pedido
                        </span>
                        <button
                          type="button"
                          onClick={() => onSetQuantity(dish.id, Math.min(99, qty + 1))}
                          aria-label="Sumar"
                          className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Gallery Strip */}
      <section className="bg-[#14100E]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F5EFE6] tracking-tight">
                Desde nuestro fogón
              </h2>
              <p className="text-xs sm:text-sm text-[#A39689] mt-1">
                Sabores tradicionales de la parrilla a leña y cocina casera.
              </p>
            </div>
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <a
                href={directWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#F5EFE6] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <WhatsAppLogoIcon className="w-4 h-4 text-[#C99A45]" />
                <span>WhatsApp</span>
              </a>
              <a
                href={config.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#F5EFE6] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <InstagramLogoIcon className="w-4 h-4 text-[#C99A45]" />
                <span>{config.instagramHandle}</span>
              </a>
            </div>
          </div>

          <div className="flex md:grid md:grid-cols-5 gap-3 overflow-x-auto no-scrollbar pb-1">
            {SAMPLE_PHOTO_LIST.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onOpenLightbox(photo)}
                aria-label={`Ampliar foto: ${photo.title}`}
                className="w-40 md:w-auto shrink-0 aspect-square rounded-xl overflow-hidden border border-[rgba(255,248,238,0.08)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C84B1C]"
              >
                <SamplePhoto spec={photo} className="w-full h-full" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
