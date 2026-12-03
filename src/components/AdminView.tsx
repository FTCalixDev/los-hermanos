import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Cloud,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { AppData, Category, Dish, RestaurantConfig, Review } from '../types';
import { DEFAULT_APP_DATA } from '../data/defaults';
import { compressImageFile, formatUYU } from '../utils/storage';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  checkIsAdminUser,
  deleteCategoryFromCloud,
  deleteDishFromCloud,
  deleteReviewFromCloud,
  ensureCloudSeededIfEmpty,
  replaceAllCloudData,
  saveCategoriesOrderToCloud,
  saveCategoryToCloud,
  saveConfigToCloud,
  saveDishToCloud,
  saveReviewToCloud,
} from '../services/firestoreService';
import { DishImage, LosHermanosEmblem, SAMPLE_PHOTO_LIST } from './LosHermanosEmblem';

interface AdminViewProps {
  data: AppData;
  onNotify: (message: string) => void;
  onExitAdmin: () => void;
}

type AdminTab = 'platos' | 'categorias' | 'config';

export const AdminView: React.FC<AdminViewProps> = ({ data, onNotify, onExitAdmin }) => {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('platos');

  // Dishes tab state
  const [dishSearch, setDishSearch] = useState('');
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [isNewDish, setIsNewDish] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Categories tab state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  // Reviews & Settings tab state
  const [configDraft, setConfigDraft] = useState<RestaurantConfig>(data.config);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [isNewReview, setIsNewReview] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const importFileRef = useRef<HTMLInputElement | null>(null);
  const seededRef = useRef(false);

  useEffect(() => {
    setConfigDraft(data.config);
  }, [data.config]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const allowed = await checkIsAdminUser(nextUser);
        setIsAdmin(allowed);
        if (allowed && !seededRef.current) {
          seededRef.current = true;
          try {
            const didSeed = await ensureCloudSeededIfEmpty(DEFAULT_APP_DATA);
            if (didSeed) {
              onNotify('Base de datos inicializada en la nube.');
            }
          } catch {
            // handled gracefully if offline
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [onNotify]);

  const filteredDishes = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    if (!q) return data.dishes;
    return data.dishes.filter(
      (d) => d.name.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)
    );
  }, [data.dishes, dishSearch]);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setAuthError('Se cerró la ventana de inicio de sesión. Intentá nuevamente.');
      } else {
        setAuthError('No pudimos iniciar sesión con Google. Verificá los permisos de ventanas emergentes.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsAdmin(false);
    onNotify('Sesión de administrador cerrada.');
  };

  const runCloudMutation = async (fn: () => Promise<void>, successMessage: string) => {
    setSaving(true);
    try {
      await fn();
      onNotify(successMessage);
    } catch {
      onNotify('Error al guardar en la nube. Verificá tu conexión y permisos.');
    } finally {
      setSaving(false);
    }
  };

  // --- DISH HANDLERS ---
  const openNewDishModal = () => {
    setIsNewDish(true);
    setUploadError('');
    setEditingDish({
      id: `dish-${Date.now()}`,
      categoryId: data.categories[0]?.id || 'cat-brasero',
      name: '',
      description: '',
      price: 0,
      image: 'sample:parrilla_fuego_lena',
      featured: false,
      outOfStock: false,
    });
  };

  const openEditDishModal = (dish: Dish) => {
    setIsNewDish(false);
    setUploadError('');
    setEditingDish({ ...dish });
  };

  const handleDishImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingDish) return;
    setCompressing(true);
    setUploadError('');
    try {
      const dataUrl = await compressImageFile(file);
      setEditingDish({ ...editingDish, image: dataUrl });
      onNotify('Foto optimizada para sincronización en la nube.');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish) return;
    if (!editingDish.name.trim()) {
      setUploadError('Ingresá el nombre del plato.');
      return;
    }
    const cleanDish: Dish = {
      ...editingDish,
      name: editingDish.name.trim(),
      description: editingDish.description.trim(),
      price: Math.max(0, Math.round(Number(editingDish.price) || 0)),
      categoryId: editingDish.categoryId || data.categories[0]?.id || 'cat-brasero',
    };

    await runCloudMutation(
      async () => {
        await saveDishToCloud(cleanDish);
        setEditingDish(null);
      },
      isNewDish
        ? 'Plato publicado en todos los dispositivos.'
        : 'Cambios guardados en todos los dispositivos.'
    );
  };

  const handleToggleStock = async (dish: Dish) => {
    await runCloudMutation(
      () => saveDishToCloud({ ...dish, outOfStock: !dish.outOfStock }),
      dish.outOfStock ? 'Plato activado en la carta.' : 'Plato marcado como agotado.'
    );
  };

  const handleDeleteDish = async (dishId: string) => {
    await runCloudMutation(
      () => deleteDishFromCloud(dishId),
      'Plato eliminado en todos los dispositivos.'
    );
  };

  // --- CATEGORY HANDLERS ---
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      order: data.categories.length,
    };
    await runCloudMutation(
      async () => {
        await saveCategoryToCloud(newCat);
        setNewCategoryName('');
      },
      `Categoría "${trimmed}" publicada.`
    );
  };

  const handleSaveCategoryRename = async (cat: Category) => {
    const trimmed = editingCatName.trim();
    if (!trimmed) return;
    await runCloudMutation(
      async () => {
        await saveCategoryToCloud({ ...cat, name: trimmed });
        setEditingCatId(null);
      },
      'Categoría renombrada.'
    );
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= data.categories.length) return;
    const next = [...data.categories];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    const reindexed = next.map((c, idx) => ({ ...c, order: idx }));
    await runCloudMutation(
      () => saveCategoriesOrderToCloud(reindexed),
      'Orden de categorías actualizado.'
    );
  };

  const handleDeleteCategory = async (catId: string) => {
    if (data.categories.length <= 1) {
      onNotify('Debe quedar al menos una categoría activa.');
      return;
    }
    const fallbackId = data.categories.find((c) => c.id !== catId)?.id || '';
    const affectedDishes = data.dishes.filter((d) => d.categoryId === catId);
    await runCloudMutation(
      () => deleteCategoryFromCloud(catId, fallbackId, affectedDishes),
      'Categoría eliminada en todos los dispositivos.'
    );
  };

  // --- CONFIG, REVIEWS & BACKUP HANDLERS ---
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await runCloudMutation(
      () => saveConfigToCloud(configDraft),
      'Configuración guardada y sincronizada.'
    );
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview || !editingReview.author.trim() || !editingReview.quote.trim()) return;
    const cleanReview: Review = {
      ...editingReview,
      author: editingReview.author.trim(),
      origin: editingReview.origin.trim(),
      quote: editingReview.quote.trim(),
      ordered: editingReview.ordered.trim(),
      rating: Math.max(1, Math.min(5, Number(editingReview.rating) || 5)),
    };
    await runCloudMutation(
      async () => {
        await saveReviewToCloud(cleanReview);
        setEditingReview(null);
      },
      isNewReview ? 'Reseña publicada.' : 'Reseña actualizada.'
    );
  };

  const handleDeleteReview = async (reviewId: string) => {
    await runCloudMutation(() => deleteReviewFromCloud(reviewId), 'Reseña eliminada.');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `los-hermanos-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Copia de seguridad descargada.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppData>;
        if (!parsed.config || !Array.isArray(parsed.dishes) || !Array.isArray(parsed.categories)) {
          onNotify('El archivo JSON no tiene el formato válido.');
          return;
        }
        const importedCategories: Category[] =
          parsed.categories.length > 0
            ? parsed.categories.map((c, idx) => ({
                id: c.id,
                name: c.name,
                order: typeof c.order === 'number' ? c.order : idx,
              }))
            : DEFAULT_APP_DATA.categories;

        const nextData: AppData = {
          config: { ...DEFAULT_APP_DATA.config, ...parsed.config },
          categories: importedCategories,
          dishes: parsed.dishes,
          reviews: Array.isArray(parsed.reviews) ? parsed.reviews : DEFAULT_APP_DATA.reviews,
        };

        await runCloudMutation(
          () => replaceAllCloudData(nextData, true),
          'Respaldo importado y sincronizado en todos los dispositivos.'
        );
      } catch {
        onNotify('Error al leer el archivo de respaldo.');
      } finally {
        if (importFileRef.current) importFileRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleResetDefaults = async () => {
    await runCloudMutation(
      async () => {
        await replaceAllCloudData(DEFAULT_APP_DATA, true);
        setConfirmResetOpen(false);
      },
      'Datos originales restaurados en la nube.'
    );
  };

  // --- AUTH LOADING ---
  if (!authReady) {
    return (
      <div className="min-h-[75vh] bg-[#14100E] flex items-center justify-center px-5 py-16">
        <div className="flex items-center gap-3 text-sm text-[#A39689]">
          <Loader2 className="w-5 h-5 animate-spin text-[#C99A45]" />
          <span>Verificando acceso de administrador...</span>
        </div>
      </div>
    );
  }

  // --- GOOGLE AUTH GATE ---
  if (!user || !isAdmin) {
    return (
      <div className="animate-page-enter min-h-[75vh] bg-[#14100E] flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm bg-[#1D1714] border border-[rgba(255,248,238,0.1)] rounded-2xl p-7 text-center">
          <div className="flex justify-center mb-4">
            <LosHermanosEmblem size="md" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#F5EFE6]">
            Panel de Administración
          </h1>
          <p className="text-xs text-[#A39689] mt-1.5 mb-6 leading-relaxed">
            Iniciá sesión con tu cuenta autorizada de Google para editar platos, fotos y precios con
            sincronización inmediata en todos los dispositivos.
          </p>

          {user && !isAdmin && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#14100E] border border-[rgba(200,75,28,0.35)] text-left flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#E58D6B] shrink-0 mt-0.5" />
              <div className="text-xs text-[#D1C6BA] leading-relaxed">
                <p className="font-semibold text-[#F5EFE6]">Cuenta sin permisos de edición</p>
                <p className="mt-0.5 text-[#A39689]">
                  Iniciaste sesión como <span className="text-[#F5EFE6]">{user.email}</span>. Usá la
                  cuenta administradora ({BOOTSTRAPPED_ADMIN_EMAIL}).
                </p>
              </div>
            </div>
          )}

          {authError && (
            <p role="alert" className="text-xs text-[#E58D6B] mb-4">
              {authError}
            </p>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Cloud className="w-4 h-4" />
              )}
              <span>{user && !isAdmin ? 'Cambiar cuenta de Google' : 'Ingresar con Google'}</span>
            </button>

            {user && !isAdmin && (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full py-2.5 rounded-lg bg-[#14100E] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#A39689] hover:text-[#F5EFE6] transition-colors cursor-pointer"
              >
                Cerrar sesión actual
              </button>
            )}

            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-2 text-xs text-[#A39689] hover:text-[#F5EFE6] transition-colors cursor-pointer"
            >
              Volver al sitio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-page-enter bg-[#14100E] min-h-[80vh]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-12">
        {/* Admin Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-7 border-b border-[rgba(255,248,238,0.08)]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5EFE6]">
              Administración · {data.config.name}
            </h1>
            <p className="text-xs text-[#A39689] mt-1 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-[#C99A45]" />
              <span>
                Conectado en la nube ({user.email}) · Cada cambio se actualiza al instante en todos
                los dispositivos.
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {saving && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#C99A45] mr-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Guardando...</span>
              </span>
            )}
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#F5EFE6] transition-colors cursor-pointer"
            >
              Ver sitio
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3.5 py-2 rounded-lg bg-[#1D1714] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#A39689] hover:text-[#F5EFE6] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>

        {/* 3 Admin Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-8">
          {[
            { id: 'platos', label: `Platos del Menú (${data.dishes.length})` },
            { id: 'categorias', label: `Categorías (${data.categories.length})` },
            { id: 'config', label: 'Reseñas y Configuración' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C84B1C] text-[#F5EFE6]'
                    : 'bg-[#1D1714] text-[#A39689] hover:text-[#F5EFE6] border border-[rgba(255,248,238,0.08)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: DISHES */}
        {activeTab === 'platos' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#8C7E72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Buscar plato en el menú..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#1D1714] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] placeholder-[#6B5F55] focus:outline-none focus:border-[#C84B1C]"
                />
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={openNewDishModal}
                className="px-4 py-2.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Plato</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDishes.map((dish) => {
                const catName =
                  data.categories.find((c) => c.id === dish.categoryId)?.name || 'Sin categoría';
                return (
                  <div
                    key={dish.id}
                    className={`bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-xl p-4 flex items-center gap-4 ${
                      dish.outOfStock ? 'opacity-60' : ''
                    }`}
                  >
                    <DishImage
                      image={dish.image}
                      alt={dish.name}
                      className="w-20 h-20 rounded-lg shrink-0 border border-[rgba(255,248,238,0.08)]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-[#8C7E72]">
                        <span>{catName}</span>
                        {dish.featured && (
                          <>
                            <span>·</span>
                            <span className="text-[#C99A45]">Destacado</span>
                          </>
                        )}
                        {dish.outOfStock && (
                          <>
                            <span>·</span>
                            <span className="text-[#C84B1C]">Agotado</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display font-semibold text-base text-[#F5EFE6] truncate mt-0.5">
                        {dish.name}
                      </h3>
                      <p className="text-sm font-semibold text-[#C99A45] tabular-nums">
                        {formatUYU(dish.price)}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => openEditDishModal(dish)}
                          className="px-2.5 py-1.5 rounded-md bg-[#14100E] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs text-[#F5EFE6] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleStock(dish)}
                          className="px-2.5 py-1.5 rounded-md bg-[#14100E] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs text-[#A39689] hover:text-[#F5EFE6] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {dish.outOfStock ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Activar</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Agotar</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteDish(dish.id)}
                          aria-label={`Eliminar ${dish.name}`}
                          className="p-1.5 rounded-md text-[#8C7E72] hover:text-[#E58D6B] hover:bg-[#14100E] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES */}
        {activeTab === 'categorias' && (
          <div className="max-w-2xl space-y-6">
            <form onSubmit={handleAddCategory} className="flex gap-2.5">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Nueva categoría (ej. Postres, Parrilla, Bebidas)"
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#1D1714] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] placeholder-[#6B5F55] focus:outline-none focus:border-[#C84B1C]"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Crear</span>
              </button>
            </form>

            <div className="space-y-2.5">
              {data.categories.map((cat, idx) => {
                const count = data.dishes.filter((d) => d.categoryId === cat.id).length;
                const isEditing = editingCatId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className="bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingCatName}
                            onChange={(e) => setEditingCatName(e.target.value)}
                            className="flex-1 px-3 py-1.5 rounded-md bg-[#14100E] border border-[#C84B1C] text-sm text-[#F5EFE6] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleSaveCategoryRename(cat)}
                            className="p-2 rounded-md bg-[#C84B1C] text-[#F5EFE6] cursor-pointer"
                            aria-label="Guardar nombre"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="p-2 rounded-md bg-[#14100E] text-[#A39689] cursor-pointer"
                            aria-label="Cancelar"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium text-sm text-[#F5EFE6]">{cat.name}</p>
                          <p className="text-xs text-[#8C7E72] tabular-nums">
                            {count} {count === 1 ? 'plato' : 'platos'}
                          </p>
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={saving || idx === 0}
                          onClick={() => handleMoveCategory(idx, -1)}
                          aria-label="Subir categoría"
                          className="p-2 rounded-md text-[#A39689] hover:text-[#F5EFE6] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={saving || idx === data.categories.length - 1}
                          onClick={() => handleMoveCategory(idx, 1)}
                          aria-label="Bajar categoría"
                          className="p-2 rounded-md text-[#A39689] hover:text-[#F5EFE6] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditingCatName(cat.name);
                          }}
                          aria-label="Renombrar categoría"
                          className="p-2 rounded-md text-[#A39689] hover:text-[#F5EFE6] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteCategory(cat.id)}
                          aria-label="Eliminar categoría"
                          className="p-2 rounded-md text-[#8C7E72] hover:text-[#E58D6B] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: REVIEWS, GENERAL CONFIG & BACKUP */}
        {activeTab === 'config' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* General Settings Form */}
            <form
              onSubmit={handleSaveConfig}
              className="lg:col-span-7 bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-semibold text-[#F5EFE6] pb-3 border-b border-[rgba(255,248,238,0.08)]">
                Datos Generales del Local
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Nombre del local</label>
                  <input
                    type="text"
                    value={configDraft.name}
                    onChange={(e) => setConfigDraft({ ...configDraft, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Dirección</label>
                  <input
                    type="text"
                    value={configDraft.address}
                    onChange={(e) => setConfigDraft({ ...configDraft, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A39689] mb-1">Titular de portada</label>
                <input
                  type="text"
                  value={configDraft.heroTitle}
                  onChange={(e) => setConfigDraft({ ...configDraft, heroTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#A39689] mb-1">Subtítulo de portada</label>
                <textarea
                  rows={2}
                  value={configDraft.heroSubtitle}
                  onChange={(e) => setConfigDraft({ ...configDraft, heroSubtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">WhatsApp (con 598)</label>
                  <input
                    type="text"
                    value={configDraft.whatsapp}
                    onChange={(e) => setConfigDraft({ ...configDraft, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">WhatsApp visible</label>
                  <input
                    type="text"
                    value={configDraft.whatsappDisplay}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, whatsappDisplay: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Teléfono alternativo</label>
                  <input
                    type="text"
                    value={configDraft.altPhone}
                    onChange={(e) => setConfigDraft({ ...configDraft, altPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Almuerzo</label>
                  <input
                    type="text"
                    value={configDraft.lunchHours}
                    onChange={(e) => setConfigDraft({ ...configDraft, lunchHours: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Cena</label>
                  <input
                    type="text"
                    value={configDraft.dinnerHours}
                    onChange={(e) => setConfigDraft({ ...configDraft, dinnerHours: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Puntaje Google</label>
                  <input
                    type="text"
                    value={configDraft.googleRating}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, googleRating: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Cant. reseñas</label>
                  <input
                    type="number"
                    value={configDraft.googleReviewCount}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        googleReviewCount: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A39689] mb-1">
                  Link directo para dejar reseña en Google Maps
                </label>
                <input
                  type="url"
                  value={configDraft.googleReviewUrl}
                  onChange={(e) =>
                    setConfigDraft({ ...configDraft, googleReviewUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Link Google Maps</label>
                  <input
                    type="url"
                    value={configDraft.googleMapsUrl}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, googleMapsUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Instagram URL</label>
                  <input
                    type="url"
                    value={configDraft.instagramUrl}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, instagramUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] disabled:opacity-60 text-sm font-semibold text-[#F5EFE6] transition-colors cursor-pointer"
              >
                Guardar Configuración en la Nube
              </button>
            </form>

            {/* Right Column: Reviews Manager + Backups */}
            <div className="lg:col-span-5 space-y-6">
              {/* Reviews Manager */}
              <div className="bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[rgba(255,248,238,0.08)]">
                  <h2 className="font-display text-xl font-semibold text-[#F5EFE6]">
                    Reseñas ({data.reviews.length})
                  </h2>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setIsNewReview(true);
                      setEditingReview({
                        id: `rev-${Date.now()}`,
                        author: '',
                        origin: 'Cliente en Google',
                        rating: 5,
                        quote: '',
                        ordered: '',
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#C84B1C] text-xs font-semibold text-[#F5EFE6] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {data.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-xl bg-[#14100E] border border-[rgba(255,248,238,0.06)] flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-sm text-[#F5EFE6]">{rev.author}</span>
                          <span className="inline-flex items-center gap-0.5 text-xs text-[#C99A45] tabular-nums">
                            <Star className="w-3 h-3 fill-[#C99A45]" />
                            {rev.rating}
                          </span>
                        </div>
                        <p className="text-xs text-[#A39689] line-clamp-2 mt-1">{rev.quote}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            setIsNewReview(false);
                            setEditingReview({ ...rev });
                          }}
                          aria-label="Editar reseña"
                          className="p-1.5 text-[#A39689] hover:text-[#F5EFE6] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteReview(rev.id)}
                          aria-label="Eliminar reseña"
                          className="p-1.5 text-[#8C7E72] hover:text-[#E58D6B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Backups & Cloud Reset */}
              <div className="bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-2xl p-6 space-y-5">
                <h2 className="font-display text-xl font-semibold text-[#F5EFE6] pb-3 border-b border-[rgba(255,248,238,0.08)]">
                  Copias de Respaldo y Nube
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="py-2.5 px-3 rounded-lg bg-[#14100E] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#F5EFE6] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar (.json)</span>
                  </button>

                  <label className="py-2.5 px-3 rounded-lg bg-[#14100E] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.1)] text-xs font-medium text-[#F5EFE6] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Importar (.json)</span>
                    <input
                      ref={importFileRef}
                      type="file"
                      accept="application/json"
                      onChange={handleImportBackup}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmResetOpen(true)}
                  className="w-full py-2.5 px-3 rounded-lg border border-[rgba(200,75,28,0.35)] text-xs font-medium text-[#E58D6B] hover:bg-[rgba(200,75,28,0.12)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar datos originales</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* DISH CREATE / EDIT MODAL */}
      {editingDish && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isNewDish ? 'Nuevo plato' : 'Editar plato'}
          onClick={() => setEditingDish(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-[#1D1714] border border-[rgba(255,248,238,0.12)] rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto p-6"
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[rgba(255,248,238,0.08)]">
              <h2 className="font-display text-xl font-semibold text-[#F5EFE6]">
                {isNewDish ? 'Nuevo Plato' : 'Editar Plato'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingDish(null)}
                aria-label="Cerrar"
                className="p-2 text-[#A39689] hover:text-[#F5EFE6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="space-y-4">
              {/* Photo Upload + Preview */}
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="w-full sm:w-36 aspect-[4/3] rounded-xl overflow-hidden border border-[rgba(255,248,238,0.1)] shrink-0">
                  <DishImage
                    image={editingDish.image}
                    alt={editingDish.name || 'Vista previa'}
                    className="w-full h-full"
                  />
                </div>
                <div className="flex-1 w-full space-y-2.5">
                  <label className="w-full py-2.5 px-3.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] text-xs font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>
                      {compressing ? 'Optimizando foto...' : 'Subir foto desde celular o PC'}
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleDishImageUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={editingDish.image.startsWith('data:') ? '' : editingDish.image}
                    onChange={(e) => setEditingDish({ ...editingDish, image: e.target.value })}
                    placeholder="O pegá una URL de imagen (opcional)"
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-xs text-[#F5EFE6] placeholder-[#6B5F55]"
                  />
                  {/* Quick picker for editorial sample photos */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                    {SAMPLE_PHOTO_LIST.map((p) => {
                      const val = `sample:${p.id}`;
                      const selected = editingDish.image === val;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setEditingDish({ ...editingDish, image: val })}
                          className={`px-2 py-1 rounded text-[11px] whitespace-nowrap shrink-0 border cursor-pointer ${
                            selected
                              ? 'bg-[#2B221D] border-[#C99A45] text-[#F5EFE6]'
                              : 'bg-[#14100E] border-[rgba(255,248,238,0.08)] text-[#8C7E72]'
                          }`}
                        >
                          {p.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#A39689] mb-1">Nombre del plato *</label>
                  <input
                    type="text"
                    required
                    value={editingDish.name}
                    onChange={(e) => setEditingDish({ ...editingDish, name: e.target.value })}
                    placeholder="Ej. Asado de tira con ensalada rusa"
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Precio ($U) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingDish.price}
                    onChange={(e) =>
                      setEditingDish({
                        ...editingDish,
                        price: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A39689] mb-1">Categoría</label>
                <select
                  value={editingDish.categoryId}
                  onChange={(e) => setEditingDish({ ...editingDish, categoryId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                >
                  {data.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#A39689] mb-1">Descripción breve</label>
                <textarea
                  rows={2}
                  value={editingDish.description}
                  onChange={(e) => setEditingDish({ ...editingDish, description: e.target.value })}
                  placeholder="Ingredientes, cocción o porción sugerida..."
                  className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#F5EFE6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingDish.featured}
                    onChange={(e) => setEditingDish({ ...editingDish, featured: e.target.checked })}
                    className="accent-[#C84B1C]"
                  />
                  <span>Destacar en portada</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-[#F5EFE6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingDish.outOfStock}
                    onChange={(e) =>
                      setEditingDish({ ...editingDish, outOfStock: e.target.checked })
                    }
                    className="accent-[#C84B1C]"
                  />
                  <span>Marcar como agotado</span>
                </label>
              </div>

              {uploadError && (
                <p role="alert" className="text-xs text-[#E58D6B]">
                  {uploadError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[rgba(255,248,238,0.08)]">
                <button
                  type="button"
                  onClick={() => setEditingDish(null)}
                  className="px-4 py-2.5 rounded-lg bg-[#14100E] text-xs font-medium text-[#A39689] hover:text-[#F5EFE6] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || compressing}
                  className="px-5 py-2.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] disabled:opacity-60 text-xs font-semibold text-[#F5EFE6] cursor-pointer"
                >
                  {saving ? 'Guardando...' : isNewDish ? 'Publicar Plato' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVIEW CREATE / EDIT MODAL */}
      {editingReview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Editar reseña"
          onClick={() => setEditingReview(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1D1714] border border-[rgba(255,248,238,0.12)] rounded-2xl p-6"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[rgba(255,248,238,0.08)]">
              <h2 className="font-display text-lg font-semibold text-[#F5EFE6]">
                {isNewReview ? 'Nueva Reseña' : 'Editar Reseña'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                aria-label="Cerrar"
                className="p-1.5 text-[#A39689] hover:text-[#F5EFE6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReview} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Etiqueta / Cliente *</label>
                  <input
                    type="text"
                    required
                    value={editingReview.author}
                    onChange={(e) => setEditingReview({ ...editingReview, author: e.target.value })}
                    placeholder="Ej. Cliente verificado"
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Origen</label>
                  <input
                    type="text"
                    value={editingReview.origin}
                    onChange={(e) => setEditingReview({ ...editingReview, origin: e.target.value })}
                    placeholder="Ej. Google Maps"
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Estrellas (1–5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    step={0.5}
                    value={editingReview.rating}
                    onChange={(e) =>
                      setEditingReview({
                        ...editingReview,
                        rating: Math.max(1, Math.min(5, parseFloat(e.target.value) || 5)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A39689] mb-1">Plato destacado</label>
                  <input
                    type="text"
                    value={editingReview.ordered}
                    onChange={(e) =>
                      setEditingReview({ ...editingReview, ordered: e.target.value })
                    }
                    placeholder="Ej. Brasero completo"
                    className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A39689] mb-1">Opinión *</label>
                <textarea
                  rows={3}
                  required
                  value={editingReview.quote}
                  onChange={(e) => setEditingReview({ ...editingReview, quote: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#14100E] border border-[rgba(255,248,238,0.1)] text-sm text-[#F5EFE6]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReview(null)}
                  className="px-4 py-2 rounded-lg bg-[#14100E] text-xs text-[#A39689] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#C84B1C] text-xs font-semibold text-[#F5EFE6] cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Guardar Reseña'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM RESET MODAL */}
      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Restaurar datos originales"
          onClick={() => setConfirmResetOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#1D1714] border border-[rgba(255,248,238,0.12)] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#F5EFE6]">
              ¿Restaurar datos originales?
            </h2>
            <p className="text-xs text-[#A39689] leading-relaxed">
              Se volverán a cargar la carta, categorías y configuración iniciales en la nube para
              todos los dispositivos.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#14100E] text-xs text-[#A39689] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleResetDefaults}
                className="px-4 py-2 rounded-lg bg-[#C84B1C] text-xs font-semibold text-[#F5EFE6] cursor-pointer"
              >
                {saving ? 'Restaurando...' : 'Restaurar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
