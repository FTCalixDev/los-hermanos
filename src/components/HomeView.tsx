import React from 'react';
import { ArrowRight, Flame, Minus, Plus, Star } from 'lucide-react';
import { CartItem, Dish, PageRoute, RestaurantConfig } from '../types';
import { buildDirectWhatsAppUrl, formatUYU, LiveStatus } from '../utils/storage';
import {
  DishImage,
  InstagramLogoIcon,
  LosHermanosEmblem,
  SAMPLE_PHOTO_LIST,
  SAMPLE_PHOTOS,
  SamplePhoto,
  SamplePhotoSpec,
  WhatsAppLogoIcon,
} from './LosHermanosEmblem';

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
      {/* Editorial Hero + Asymmetric Bento Grid */}
      <section className="bg-[#14100E] border-b border-[rgba(255,248,238,0.08)]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A39689] mb-7 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-[#F5EFE6] font-medium">
                    <Flame
                      className={`w-3.5 h-3.5 ${liveStatus.isOpen ? 'text-[#C84B1C]' : 'text-[#8C7E72]'}`}
                      strokeWidth={1.75}
                    />
                    {liveStatus.detailLabel}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span className="inline-flex items-center gap-1 text-[#C99A45] font-medium">
                    <Star className="w-3.5 h-3.5 fill-[#C99A45] text-[#C99A45]" />
                    {config.googleRating} ({config.googleReviewCount} reseñas)
                  </span>
                </div>

                <div className="flex items-center gap-5 mb-6">
                  <LosHermanosEmblem size="lg" />
                  <div>
                    <p className="text-xs tracking-[0.16em] uppercase text-[#C99A45] font-medium mb-1">
                      San Gregorio de Polanco
                    </p>
                    <p className="font-display text-xl sm:text-2xl text-[#F5EFE6] font-semibold">
                      Restaurante y Parrillada
                    </p>
                  </div>
                </div>

                <h1
                  className="font-display font-semibold text-[#F5EFE6] tracking-tight leading-[1.08] mb-5"
                  style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
                >
                  {config.heroTitle.replace(/\.+$/, '')}
                </h1>

                <p className="text-sm sm:text-base text-[#B5A89C] leading-relaxed max-w-xl mb-8 line-clamp-2">
                  {config.heroSubtitle}
                </p>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('carta')}
                    className="px-6 py-3.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] text-sm font-semibold text-[#F5EFE6] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Ver La Carta</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('ubicacion')}
                    className="px-5 py-3.5 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.12)] text-sm font-medium text-[#F5EFE6] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Reservar Mesa
                  </button>

                  {/* Direct Instagram & Direct WhatsApp (NO automatic message) Logo Buttons */}
                  <div className="flex items-center gap-2">
                    <a
                      href={directWhatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir chat directo de WhatsApp"
                      title="WhatsApp directo"
                      className="w-12 h-12 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.12)] hover:border-[#C99A45]/50 text-[#F5EFE6] inline-flex items-center justify-center transition-colors"
                    >
                      <WhatsAppLogoIcon className="w-5 h-5" />
                    </a>
                    <a
                      href={config.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir Instagram oficial"
                      title={config.instagramHandle}
                      className="w-12 h-12 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.12)] hover:border-[#C99A45]/50 text-[#F5EFE6] inline-flex items-center justify-center transition-colors"
                    >
                      <InstagramLogoIcon className="w-5 h-5" />
                    </a>
                  </div>
                </div>

                <div className="mt-7 pt-5 border-t border-[rgba(255,248,238,0.08)] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A39689] tabular-nums">
                  <span>{config.address}</span>
                  <span aria-hidden="true">·</span>
                  <span>Mediodía {config.lunchHours}</span>
                  <span aria-hidden="true">·</span>
                  <span>Noche {config.dinnerHours}</span>
                </div>
              </div>
            </div>

            {/* Asymmetric Bento Grid with Editorial Sample Photography */}
            <div className="lg:col-span-6 grid grid-cols-12 gap-3.5 items-stretch min-h-[320px] sm:min-h-[400px]">
              <div className="col-span-7 rounded-2xl overflow-hidden border border-[rgba(255,248,238,0.08)]">
                <SamplePhoto
                  spec={SAMPLE_PHOTOS.parrilla_fuego_lena}
                  className="w-full h-full min-h-[300px]"
                  onClick={() => onOpenLightbox(SAMPLE_PHOTOS.parrilla_fuego_lena)}
                />
              </div>
              <div className="col-span-5 grid grid-rows-2 gap-3.5">
                <div className="rounded-2xl overflow-hidden border border-[rgba(255,248,238,0.08)]">
                  <SamplePhoto
                    spec={SAMPLE_PHOTOS.asado_tira_rusa}
                    className="w-full h-full min-h-[142px]"
                    onClick={() => onOpenLightbox(SAMPLE_PHOTOS.asado_tira_rusa)}
                  />
                </div>
                <div className="rounded-2xl overflow-hidden border border-[rgba(255,248,238,0.08)]">
                  <SamplePhoto
                    spec={SAMPLE_PHOTOS.brasero_mesa}
                    className="w-full h-full min-h-[142px]"
                    onClick={() => onOpenLightbox(SAMPLE_PHOTOS.brasero_mesa)}
                  />
                </div>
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

      {/* Clean Gallery Strip (Editorial Sample Imagery — Ready for Custom Replacement) */}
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
