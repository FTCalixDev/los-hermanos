import React, { useState } from 'react';
import {
  Accessibility,
  Car,
  Clock,
  CreditCard,
  ExternalLink,
  MapPin,
  Phone,
  Send,
  ShoppingBag,
  Sun,
  Utensils,
} from 'lucide-react';
import { RestaurantConfig } from '../types';
import { buildDirectWhatsAppUrl, buildReservationWhatsAppUrl } from '../utils/storage';
import { InstagramLogoIcon, WhatsAppLogoIcon } from './LosHermanosEmblem';

interface LocationViewProps {
  config: RestaurantConfig;
}

export const LocationView: React.FC<LocationViewProps> = ({ config }) => {
  const [name, setName] = useState('');
  const [guests, setGuests] = useState('4 personas');
  const [day, setDay] = useState('Hoy');
  const [shift, setShift] = useState(`Cena (${config.dinnerHours})`);
  const [preference, setPreference] = useState('Salón interior');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Ingresá tu nombre para enviar la reserva.');
      return;
    }
    setError('');
    const url = buildReservationWhatsAppUrl({
      config,
      name,
      guests,
      day,
      shift,
      preference,
    });
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const amenities = [
    { icon: Utensils, label: 'Salón climatizado' },
    { icon: Sun, label: 'Terraza exterior' },
    { icon: ShoppingBag, label: 'Delivery y para llevar' },
    { icon: CreditCard, label: 'Tarjetas y NFC' },
    { icon: Accessibility, label: 'Acceso sillas de ruedas' },
    { icon: Car, label: 'Estacionamiento gratis' },
  ];

  const directWhatsAppHref = buildDirectWhatsAppUrl(config.whatsapp);

  return (
    <div className="animate-page-enter bg-[#14100E] min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-16">
        <div className="mb-10">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5EFE6] tracking-tight">
            Ubicación, Horarios y Reservas
          </h1>
          <p className="text-sm text-[#A39689] mt-1.5">
            {config.address} · {config.city}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Embedded Map + Hours + Direct Contact Buttons + Amenities */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Map Card */}
            <div className="bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-2xl overflow-hidden">
              <div className="h-64 sm:h-72 w-full bg-[#14100E]">
                <iframe
                  title={`Mapa de ${config.name}`}
                  src={config.googleMapsEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#C99A45] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <p className="font-medium text-sm text-[#F5EFE6]">{config.address}</p>
                    <p className="text-xs text-[#A39689]">{config.city}</p>
                  </div>
                </div>
                <a
                  href={config.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-lg bg-[#F5EFE6] hover:bg-[#E7DCCB] text-xs font-semibold text-[#1F1916] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Cómo llegar en Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Hours, Phones, Direct Social Buttons & Amenities */}
            <div className="bg-[#1D1714] border border-[rgba(255,248,238,0.08)] rounded-2xl p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-5 border-b border-[rgba(255,248,238,0.08)] tabular-nums">
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#C99A45] shrink-0 mt-1" />
                  <div className="text-sm">
                    <p className="font-medium text-[#F5EFE6] mb-1">Horarios</p>
                    <p className="text-xs text-[#A39689]">Mediodía: {config.lunchHours} hs</p>
                    <p className="text-xs text-[#A39689] mt-0.5">Noche: {config.dinnerHours} hs</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#C99A45] shrink-0 mt-1" />
                  <div className="text-sm">
                    <p className="font-medium text-[#F5EFE6] mb-1">Teléfonos directos</p>
                    <a
                      href={directWhatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-xs text-[#C99A45] hover:underline"
                    >
                      WhatsApp: {config.whatsappDisplay}
                    </a>
                    {config.altPhone && (
                      <a
                        href={`tel:+598${config.altPhone.replace(/\D/g, '').replace(/^0/, '')}`}
                        className="block text-xs text-[#A39689] hover:text-[#F5EFE6] mt-0.5"
                      >
                        Alternativo: {config.altPhone}
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Direct WhatsApp (No Auto-Message) & Instagram Logo Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-5 border-b border-[rgba(255,248,238,0.08)]">
                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-xl bg-[#14100E] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.12)] text-xs font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppLogoIcon className="w-4 h-4 text-[#C99A45]" />
                  <span>Escribir por WhatsApp</span>
                </a>
                <a
                  href={config.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-xl bg-[#14100E] hover:bg-[#271F1B] border border-[rgba(255,248,238,0.12)] text-xs font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <InstagramLogoIcon className="w-4 h-4 text-[#C99A45]" />
                  <span>Ver Instagram ({config.instagramHandle})</span>
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {amenities.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex items-center gap-2.5 text-xs text-[#D1C6BA]">
                      <Icon className="w-4 h-4 text-[#C99A45] shrink-0" strokeWidth={1.75} />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Clean Table Reservation Form */}
          <div className="lg:col-span-5 bg-[#F5EFE6] text-[#1F1916] rounded-2xl p-6 sm:p-8 border border-[#E3D9CB] flex flex-col justify-between">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="pb-4 border-b border-[#DFD4C4]">
                <h2 className="font-display text-2xl font-semibold text-[#1F1916]">
                  Reservar Mesa
                </h2>
                <p className="text-xs text-[#6B5F55] mt-1">
                  Confirmación directa con nuestro equipo por WhatsApp.
                </p>
              </div>

              <div>
                <label htmlFor="res-name" className="block text-xs font-medium text-[#5C5147] mb-1.5">
                  Nombre y apellido <span className="text-[#C84B1C]">*</span>
                </label>
                <input
                  id="res-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Ingresá tu nombre y apellido"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#EFE7DB] border border-[#D4C7B5] text-sm text-[#1F1916] placeholder-[#8C7E72] focus:outline-none focus:border-[#C84B1C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="res-guests" className="block text-xs font-medium text-[#5C5147] mb-1.5">
                    Personas
                  </label>
                  <select
                    id="res-guests"
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#EFE7DB] border border-[#D4C7B5] text-sm text-[#1F1916] focus:outline-none focus:border-[#C84B1C]"
                  >
                    <option value="2 personas">2 personas</option>
                    <option value="3 a 4 personas">3 a 4 personas</option>
                    <option value="5 a 6 personas">5 a 6 personas</option>
                    <option value="Más de 6 personas">Más de 6 personas</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="res-day" className="block text-xs font-medium text-[#5C5147] mb-1.5">
                    Día
                  </label>
                  <select
                    id="res-day"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#EFE7DB] border border-[#D4C7B5] text-sm text-[#1F1916] focus:outline-none focus:border-[#C84B1C]"
                  >
                    <option value="Hoy">Hoy</option>
                    <option value="Mañana">Mañana</option>
                    <option value="Este fin de semana">Este fin de semana</option>
                    <option value="Otra fecha">Otra fecha</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="res-shift" className="block text-xs font-medium text-[#5C5147] mb-1.5">
                  Turno
                </label>
                <select
                  id="res-shift"
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#EFE7DB] border border-[#D4C7B5] text-sm text-[#1F1916] focus:outline-none focus:border-[#C84B1C]"
                >
                  <option value={`Almuerzo (${config.lunchHours})`}>
                    Almuerzo ({config.lunchHours} hs)
                  </option>
                  <option value={`Cena (${config.dinnerHours})`}>
                    Cena ({config.dinnerHours} hs)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5147] mb-1.5">
                  Preferencia de espacio
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Salón interior', 'Terraza exterior'].map((space) => {
                    const active = preference === space;
                    return (
                      <button
                        key={space}
                        type="button"
                        onClick={() => setPreference(space)}
                        className={`py-2.5 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1F1916] text-[#F5EFE6] border-[#1F1916]'
                            : 'bg-[#EFE7DB] text-[#5C5147] border-[#D4C7B5] hover:border-[#1F1916]'
                        }`}
                      >
                        {space}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs text-[#C84B1C] font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full mt-2 py-3.5 px-5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] text-sm font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Confirmar Reserva por WhatsApp</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
