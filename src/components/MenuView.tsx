import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import { CartItem, Category, Dish } from '../types';
import { formatUYU } from '../utils/storage';
import { DishImage } from './LosHermanosEmblem';

interface MenuViewProps {
  categories: Category[];
  dishes: Dish[];
  cart: CartItem[];
  onAddToCart: (dishId: string) => void;
  onSetQuantity: (dishId: string, qty: number) => void;
  onOpenCart: () => void;
}

export const MenuView: React.FC<MenuViewProps> = ({
  categories,
  dishes,
  cart,
  onAddToCart,
  onSetQuantity,
  onOpenCart,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes.filter((dish) => {
      const matchesCategory = activeCategory === 'all' || dish.categoryId === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        dish.name.toLowerCase().includes(q) ||
        dish.description.toLowerCase().includes(q)
      );
    });
  }, [dishes, activeCategory, searchQuery]);

  const getQty = (dishId: string) => cart.find((c) => c.dishId === dishId)?.quantity || 0;

  const cartSummary = useMemo(() => {
    let units = 0;
    let total = 0;
    cart.forEach((item) => {
      const dish = dishes.find((d) => d.id === item.dishId);
      if (dish && !dish.outOfStock) {
        units += item.quantity;
        total += dish.price * item.quantity;
      }
    });
    return { units, total };
  }, [cart, dishes]);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  return (
    <div className="animate-page-enter bg-[#14100E] min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-14">
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-7">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6] tracking-tight">
              La Carta
            </h1>
            <p className="text-sm text-[#A39689] mt-1.5">
              Agregá tus platos al pedido y envialo en un toque por WhatsApp.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#8C7E72] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar plato o ingrediente..."
              aria-label="Buscar en la carta"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#1D1714] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] placeholder-[#7B6E63] focus:outline-none focus:border-[#C84B1C]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#A39689] hover:text-[#F5EFE6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs (Horizontally swipeable on mobile) */}
        <div
          role="tablist"
          aria-label="Categorías de la carta"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-8 border-b border-[rgba(255,248,238,0.08)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#C84B1C] text-[#F5EFE6]'
                : 'bg-[#1D1714] text-[#B5A89C] hover:text-[#F5EFE6] border border-[rgba(255,248,238,0.08)]'
            }`}
          >
            Todos
          </button>
          {categories.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C84B1C] text-[#F5EFE6]'
                    : 'bg-[#1D1714] text-[#B5A89C] hover:text-[#F5EFE6] border border-[rgba(255,248,238,0.08)]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Empty State */}
        {filteredDishes.length === 0 ? (
          <div className="py-16 text-center bg-[#1D1714] rounded-2xl border border-[rgba(255,248,238,0.08)] px-6">
            <p className="font-display text-xl text-[#F5EFE6]">No encontramos ese plato</p>
            <p className="text-sm text-[#A39689] mt-1">
              Probá con otra palabra o limpiá los filtros para ver toda la carta.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
              className="mt-5 px-4 py-2 rounded-lg bg-[#C84B1C] text-xs font-semibold text-[#F5EFE6] cursor-pointer"
            >
              Ver toda la carta
            </button>
          </div>
        ) : (
          <>
            {/* DESKTOP GRID (>= 768px): 2–3 Editorial Cards with 4:3 Uniform Imagery */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDishes.map((dish) => {
                const qty = getQty(dish.id);
                const catName = categoryNameMap.get(dish.categoryId);
                return (
                  <article
                    key={dish.id}
                    className={`group bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-2xl overflow-hidden flex flex-col justify-between transition-opacity ${
                      dish.outOfStock ? 'opacity-55' : ''
                    }`}
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden">
                        <DishImage image={dish.image} alt={dish.name} className="w-full h-full" />
                        {dish.outOfStock && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <span className="px-3 py-1 bg-[#14100E]/90 text-xs font-medium text-[#F5EFE6] rounded-md border border-[rgba(255,248,238,0.16)]">
                              Agotado
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#8C7E72] mb-1.5">
                          <span>{catName || 'Especialidad'}</span>
                          {dish.outOfStock && <span className="text-[#C84B1C]">Sin stock</span>}
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <h2 className="font-display text-lg font-semibold text-[#F5EFE6] leading-snug">
                            {dish.name}
                          </h2>
                          <span className="text-sm font-semibold text-[#C99A45] tabular-nums whitespace-nowrap shrink-0">
                            {formatUYU(dish.price)}
                          </span>
                        </div>

                        <p className="text-sm text-[#A39689] leading-relaxed mt-2 line-clamp-2">
                          {dish.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-1">
                      {dish.outOfStock ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.06)] text-xs font-medium text-[#7B6E63] cursor-not-allowed"
                        >
                          No disponible hoy
                        </button>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAddToCart(dish.id)}
                          className="w-full py-2.5 px-4 rounded-lg bg-[#271F1B] hover:bg-[#C84B1C] border border-[rgba(255,248,238,0.1)] hover:border-[#C84B1C] text-xs font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar</span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-between rounded-lg bg-[#C84B1C] text-[#F5EFE6] px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => onSetQuantity(dish.id, qty - 1)}
                            aria-label={`Restar ${dish.name}`}
                            className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-black/15 transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-semibold tabular-nums">{qty}</span>
                          <button
                            type="button"
                            onClick={() => onSetQuantity(dish.id, Math.min(99, qty + 1))}
                            aria-label={`Sumar ${dish.name}`}
                            disabled={qty >= 99}
                            className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-black/15 disabled:opacity-40 transition-colors cursor-pointer"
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

            {/* MOBILE APP LIST (< 768px): Compact Thumb-Friendly Cards */}
            <div className="md:hidden space-y-3">
              {filteredDishes.map((dish) => {
                const qty = getQty(dish.id);
                return (
                  <article
                    key={dish.id}
                    className={`bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-2xl p-3 flex items-center gap-3.5 ${
                      dish.outOfStock ? 'opacity-55' : ''
                    }`}
                  >
                    <div className="relative w-22 h-22 rounded-xl overflow-hidden shrink-0 border border-[rgba(255,248,238,0.06)]">
                      <DishImage image={dish.image} alt={dish.name} className="w-full h-full" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-base font-semibold text-[#F5EFE6] leading-tight truncate">
                          {dish.name}
                        </h2>
                      </div>
                      <p className="text-xs text-[#A39689] mt-1 line-clamp-2 leading-snug">
                        {dish.description}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#C99A45] tabular-nums">
                          {formatUYU(dish.price)}
                        </span>

                        {dish.outOfStock ? (
                          <span className="text-[11px] font-medium text-[#8C7E72]">Agotado</span>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => onAddToCart(dish.id)}
                            aria-label={`Agregar ${dish.name}`}
                            className="w-10 h-10 rounded-xl bg-[#C84B1C] active:scale-95 text-[#F5EFE6] flex items-center justify-center transition-transform cursor-pointer shrink-0"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        ) : (
                          <div className="inline-flex items-center rounded-xl bg-[#C84B1C] text-[#F5EFE6]">
                            <button
                              type="button"
                              onClick={() => onSetQuantity(dish.id, qty - 1)}
                              aria-label="Restar"
                              className="w-9 h-9 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onSetQuantity(dish.id, Math.min(99, qty + 1))}
                              aria-label="Sumar"
                              disabled={qty >= 99}
                              className="w-9 h-9 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {/* Inline Floating Order Bar on Desktop when Cart has items */}
        {cartSummary.units > 0 && (
          <div className="mt-10 hidden md:flex items-center justify-between gap-4 p-4 rounded-xl bg-[#1D1714] border border-[rgba(255,248,238,0.12)]">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-5 h-5 text-[#C99A45]" />
              <p className="text-sm text-[#F5EFE6] tabular-nums">
                Tenés <strong>{cartSummary.units}</strong>{' '}
                {cartSummary.units === 1 ? 'plato' : 'platos'} en tu pedido · Total{' '}
                <strong className="text-[#C99A45]">{formatUYU(cartSummary.total)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCart}
              className="px-5 py-2.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] text-xs font-semibold text-[#F5EFE6] transition-colors cursor-pointer"
            >
              Revisar y enviar por WhatsApp
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
