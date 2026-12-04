import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Home,
  Lock,
  MapPin,
  ShoppingBag,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AppData, CartItem, PageRoute } from './types';
import {
  buildDirectWhatsAppUrl,
  getUruguayLiveStatus,
  loadCachedAppData,
  loadCart,
  saveCachedAppData,
  saveCart,
} from './utils/storage';
import { fetchRestaurantData, subscribeToLiveUpdates } from './services/apiService';
import {
  InstagramLogoIcon,
  LosHermanosEmblem,
  SamplePhoto,
  SamplePhotoSpec,
  WhatsAppLogoIcon,
} from './components/LosHermanosEmblem';
import { HomeView } from './components/HomeView';
import { MenuView } from './components/MenuView';
import { ReviewsView } from './components/ReviewsView';
import { LocationView } from './components/LocationView';
import { AdminView } from './components/AdminView';
import { CartDrawer } from './components/CartDrawer';
import { IntroLoader } from './components/IntroLoader';

const VALID_ROUTES: PageRoute[] = ['inicio', 'carta', 'resenas', 'ubicacion', 'admin'];

function parseHashRoute(): PageRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase() as PageRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'inicio';
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadCachedAppData());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [route, setRoute] = useState<PageRoute>(() => parseHashRoute());
  const [cartOpen, setCartOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<SamplePhotoSpec | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [introDone, setIntroDone] = useState<boolean>(() => parseHashRoute() === 'admin');
  const desktopLogoRef = useRef<HTMLSpanElement | null>(null);
  const mobileLogoRef = useRef<HTMLSpanElement | null>(null);

  const getTargetLogoEl = useCallback(() => {
    const desktopEl = desktopLogoRef.current;
    if (desktopEl && desktopEl.offsetWidth > 0 && desktopEl.offsetHeight > 0) {
      return desktopEl;
    }
    const mobileEl = mobileLogoRef.current;
    if (mobileEl && mobileEl.offsetWidth > 0 && mobileEl.offsetHeight > 0) {
      return mobileEl;
    }
    return null;
  }, []);

  const handleIntroLandingComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const handleDataSynced = useCallback((nextData: AppData) => {
    setData(nextData);
    saveCachedAppData(nextData);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Real-time cross-device synchronization from backend server + SSE
  useEffect(() => {
    let active = true;
    fetchRestaurantData()
      .then((serverData) => {
        if (!active) return;
        handleDataSynced(serverData);
      })
      .catch(() => {
        // Fallback silently to cached/default data if served statically without API
      });

    const unsubscribe = subscribeToLiveUpdates((serverData) => {
      if (!active) return;
      handleDataSynced(serverData);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [handleDataSynced]);

  // Sync hash routing
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((target: PageRoute) => {
    if (window.location.hash !== `#${target}`) {
      window.location.hash = `#${target}`;
    } else {
      setRoute(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Persist cart on change
  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  // Clean out deleted or out-of-stock dishes from active count
  const activeCartCount = useMemo(() => {
    return cart.reduce((sum, item) => {
      const dish = data.dishes.find((d) => d.id === item.dishId);
      if (!dish || dish.outOfStock) return sum;
      return sum + item.quantity;
    }, 0);
  }, [cart, data.dishes]);

  const handleAddToCart = useCallback(
    (dishId: string) => {
      const dish = data.dishes.find((d) => d.id === dishId);
      if (!dish || dish.outOfStock) return;
      setCart((prev) => {
        const existing = prev.find((i) => i.dishId === dishId);
        if (existing) {
          return prev.map((i) =>
            i.dishId === dishId ? { ...i, quantity: Math.min(99, i.quantity + 1) } : i
          );
        }
        return [...prev, { dishId, quantity: 1 }];
      });
      showToast(`${dish.name} agregado al pedido`);
    },
    [data.dishes, showToast]
  );

  const handleSetQuantity = useCallback((dishId: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i.dishId !== dishId);
      const clamped = Math.max(1, Math.min(99, qty));
      const exists = prev.some((i) => i.dishId === dishId);
      if (!exists) return [...prev, { dishId, quantity: clamped }];
      return prev.map((i) => (i.dishId === dishId ? { ...i, quantity: clamped } : i));
    });
  }, []);

  const handleRemoveItem = useCallback((dishId: string) => {
    setCart((prev) => prev.filter((i) => i.dishId !== dishId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
    showToast('Pedido vaciado');
  }, [showToast]);

  const liveStatus = useMemo(() => getUruguayLiveStatus(data.config), [data.config]);
  const directWhatsAppHref = useMemo(
    () => buildDirectWhatsAppUrl(data.config.whatsapp),
    [data.config.whatsapp]
  );

  const navItems: { id: Exclude<PageRoute, 'admin'>; label: string }[] = [
    { id: 'inicio', label: 'Inicio' },
    { id: 'carta', label: 'La Carta' },
    { id: 'resenas', label: 'Reseñas' },
    { id: 'ubicacion', label: 'Ubicación' },
  ];

  return (
    <div className="min-h-screen bg-[#14100E] text-[#F5EFE6] flex flex-col pb-[72px] md:pb-0">
      {!introDone && (
        <IntroLoader
          getTargetLogoEl={getTargetLogoEl}
          onLandingComplete={handleIntroLandingComplete}
        />
      )}

      {/* DESKTOP EDITORIAL HEADER (>= 768px) */}
      <header className="hidden md:block sticky top-0 z-40 bg-[#14100E]/90 backdrop-blur-md border-b border-[rgba(255,248,238,0.08)]">
        <div className="max-w-6xl mx-auto px-8 lg:px-10 h-18 flex items-center justify-between gap-8">
          {/* Left: Brand Lockup (Larger emblem inside exact unchanged h-18 navbar height) */}
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="flex items-center gap-3 text-left cursor-pointer whitespace-nowrap shrink-0 h-full"
          >
            <span
              ref={desktopLogoRef}
              className={`inline-flex items-center justify-center transition-opacity duration-200 ${
                introDone ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <LosHermanosEmblem size="header" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-[#F5EFE6]">
              {data.config.name}
            </span>
          </button>

          {/* Center: 4 Clean Navigation Links */}
          <nav aria-label="Navegación principal" className="flex items-center gap-7">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b ${
                    active
                      ? 'text-[#F5EFE6] border-[#C84B1C]'
                      : 'text-[#A39689] border-transparent hover:text-[#F5EFE6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Cart Button + Sober Reservar CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Abrir pedido"
              className="relative px-3.5 py-2 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#F5EFE6] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#C99A45]" />
              <span>Pedido</span>
              {activeCartCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#C84B1C] text-[11px] font-semibold text-[#F5EFE6] inline-flex items-center justify-center tabular-nums">
                  {activeCartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('ubicacion')}
              className="px-4 py-2 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] text-xs font-semibold text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reservar
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE MINIMALIST NATIVE HEADER (< 768px — NO HAMBURGER MENU) */}
      <header className="md:hidden sticky top-0 z-40 bg-[#14100E]/92 backdrop-blur-md border-b border-[rgba(255,248,238,0.08)]">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 h-full"
          >
            <span
              ref={mobileLogoRef}
              className={`inline-flex items-center justify-center transition-opacity duration-200 ${
                introDone ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <LosHermanosEmblem size="header-mobile" />
            </span>
            <span className="font-display text-base font-semibold text-[#F5EFE6]">
              {data.config.name}
            </span>
          </button>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-[#A39689] font-medium whitespace-nowrap">
              {liveStatus.shortLabel}
            </span>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Ver pedido"
              className="relative w-10 h-10 rounded-full bg-[#1D1714] border border-[rgba(255,248,238,0.1)] flex items-center justify-center text-[#F5EFE6] cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#C99A45]" />
              {activeCartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#C84B1C] text-[10px] font-semibold text-[#F5EFE6] flex items-center justify-center tabular-nums">
                  {activeCartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ACTIVE SUBPAGE VIEW */}
      <main className="flex-1">
        {route === 'inicio' && (
          <HomeView
            config={data.config}
            dishes={data.dishes}
            cart={cart}
            liveStatus={liveStatus}
            onNavigate={navigate}
            onAddToCart={handleAddToCart}
            onSetQuantity={handleSetQuantity}
            onOpenLightbox={setLightboxPhoto}
          />
        )}

        {route === 'carta' && (
          <MenuView
            categories={data.categories}
            dishes={data.dishes}
            cart={cart}
            onAddToCart={handleAddToCart}
            onSetQuantity={handleSetQuantity}
            onOpenCart={() => setCartOpen(true)}
          />
        )}

        {route === 'resenas' && <ReviewsView config={data.config} reviews={data.reviews} />}

        {route === 'ubicacion' && <LocationView config={data.config} />}

        {route === 'admin' && (
          <AdminView
            data={data}
            onDataSynced={handleDataSynced}
            onNotify={showToast}
            onExitAdmin={() => navigate('inicio')}
          />
        )}
      </main>

      {/* QUIET ARCHITECTURAL FOOTER WITH INSTAGRAM, DIRECT WHATSAPP (NO AUTO-MESSAGE) & ADMIN ACCESS */}
      <footer className="bg-[#0F0C0A] border-t border-[rgba(255,248,238,0.08)] text-[#A39689]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[rgba(255,248,238,0.06)]">
            <div className="md:col-span-5 flex items-center gap-4">
              <LosHermanosEmblem size="md" />
              <div>
                <p className="font-display text-base font-semibold text-[#F5EFE6]">
                  Restaurante y Parrillada “{data.config.name}”
                </p>
                <p className="text-xs text-[#A39689] mt-1">{data.config.address}</p>
                <p className="text-xs text-[#8C7E72]">{data.config.city}</p>
              </div>
            </div>

            <div className="md:col-span-4 text-xs space-y-1.5 tabular-nums">
              <p className="text-[#F5EFE6] font-medium">Horarios y Contacto</p>
              <p>
                Mediodía {data.config.lunchHours} · Noche {data.config.dinnerHours} hs
              </p>
              <p>
                WhatsApp: <span className="text-[#F5EFE6]">{data.config.whatsappDisplay}</span>
                {data.config.altPhone ? ` · Alt: ${data.config.altPhone}` : ''}
              </p>
            </div>

            <div className="md:col-span-3 flex flex-col md:items-end justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp directo"
                  className="px-3 py-2 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-[#F5EFE6] inline-flex items-center gap-1.5 transition-colors"
                >
                  <WhatsAppLogoIcon className="w-4 h-4 text-[#C99A45]" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={data.config.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram oficial"
                  className="px-3 py-2 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-[#F5EFE6] inline-flex items-center gap-1.5 transition-colors"
                >
                  <InstagramLogoIcon className="w-4 h-4 text-[#C99A45]" />
                  <span>Instagram</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => navigate('admin')}
                className="inline-flex items-center gap-1.5 text-[#7B6E63] hover:text-[#F5EFE6] transition-colors cursor-pointer self-start md:self-end"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Acceso Admin</span>
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7B6E63]">
            <p>© {new Date().getFullYear()} Restaurante y Parrillada “{data.config.name}”.</p>
            <p>Propuesta de diseño web por CalixDev</p>
          </div>
        </div>
      </footer>

      {/* MOBILE FIXED BOTTOM TAB BAR (< 768px — 5 NATIVE TABS) */}
      <nav
        aria-label="Navegación inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#14100E]/95 backdrop-blur-md border-t border-[rgba(255,248,238,0.1)] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              route === 'inicio' ? 'text-[#C84B1C]' : 'text-[#A39689]'
            }`}
          >
            <Home className="w-5 h-5" strokeWidth={route === 'inicio' ? 2.1 : 1.75} />
            <span className="text-[10px] font-medium">Inicio</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('carta')}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              route === 'carta' ? 'text-[#C84B1C]' : 'text-[#A39689]'
            }`}
          >
            <UtensilsCrossed className="w-5 h-5" strokeWidth={route === 'carta' ? 2.1 : 1.75} />
            <span className="text-[10px] font-medium">Carta</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center justify-center gap-1 text-[#F5EFE6] cursor-pointer"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5 text-[#C99A45]" strokeWidth={1.9} />
              {activeCartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#C84B1C] text-[10px] font-semibold text-[#F5EFE6] flex items-center justify-center tabular-nums">
                  {activeCartCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium">Pedido</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('resenas')}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              route === 'resenas' ? 'text-[#C84B1C]' : 'text-[#A39689]'
            }`}
          >
            <Star className="w-5 h-5" strokeWidth={route === 'resenas' ? 2.1 : 1.75} />
            <span className="text-[10px] font-medium">Reseñas</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('ubicacion')}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              route === 'ubicacion' ? 'text-[#C84B1C]' : 'text-[#A39689]'
            }`}
          >
            <MapPin className="w-5 h-5" strokeWidth={route === 'ubicacion' ? 2.1 : 1.75} />
            <span className="text-[10px] font-medium">Ubicación</span>
          </button>
        </div>
      </nav>

      {/* CART DRAWER / MOBILE BOTTOM SHEET */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        dishes={data.dishes}
        config={data.config}
        onSetQuantity={handleSetQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onGoToMenu={() => navigate('carta')}
      />

      {/* CLEAN LIGHTBOX MODAL FOR EDITORIAL GALLERY PHOTOS */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-[#1D1714] border border-[rgba(255,248,238,0.12)] rounded-2xl overflow-hidden"
          >
            <div className="aspect-[4/3] w-full">
              <SamplePhoto spec={lightboxPhoto} className="w-full h-full" />
            </div>
            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#F5EFE6]">
                  {lightboxPhoto.title}
                </h3>
                <p className="text-xs text-[#A39689] mt-0.5">{lightboxPhoto.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Cerrar foto"
                className="w-9 h-9 rounded-full bg-[#14100E] flex items-center justify-center text-[#F5EFE6] hover:bg-[#C84B1C] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTLE FEEDBACK TOAST */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#F5EFE6] text-[#1F1916] text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
