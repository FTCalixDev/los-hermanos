import React, { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import imgParrillaFuego from '../assets/images/parrilla_fuego_lena_1796336863735.jpg';
import imgBraseroMesa from '../assets/images/brasero_mesa_1796336865042.jpg';
import imgAsadoRusa from '../assets/images/asado_tira_rusa_1796336864335.jpg';
import imgMilanesaNapo from '../assets/images/milanesa_napolitana_1796336865511.jpg';
import imgBodegaPastas from '../assets/images/bodega_tannat_pastas_1796336865450.jpg';

export interface SamplePhotoSpec {
  id: string;
  src: string;
  title: string;
  caption: string;
  tag: string;
}

export const SAMPLE_PHOTOS: Record<string, SamplePhotoSpec> = {
  parrilla_fuego_lena: {
    id: 'parrilla_fuego_lena',
    src: imgParrillaFuego,
    title: 'Parrilla a Leña',
    caption: 'Brasas de monte y cortes tradicionales asados a fuego lento.',
    tag: 'Brasas',
  },
  brasero_mesa: {
    id: 'brasero_mesa',
    src: imgBraseroMesa,
    title: 'Brasero para Compartir',
    caption: 'Selección de carnes y achuras servidas calientes en la mesa.',
    tag: 'Brasero',
  },
  asado_tira_rusa: {
    id: 'asado_tira_rusa',
    src: imgAsadoRusa,
    title: 'Asado de Tira con Rusa',
    caption: 'Costillar ancho a las brasas acompañado de ensalada rusa casera.',
    tag: 'Parrilla',
  },
  milanesa_napolitana: {
    id: 'milanesa_napolitana',
    src: imgMilanesaNapo,
    title: 'Milanesa Napolitana',
    caption: 'Porción abundante con salsa casera, muzzarella gratinada y papas fritas.',
    tag: 'Minutas',
  },
  bodega_tannat_pastas: {
    id: 'bodega_tannat_pastas',
    src: imgBodegaPastas,
    title: 'Pastas y Tannat de Bodega',
    caption: 'Pastas artesanales con estofado de carne y vinos uruguayos.',
    tag: 'Cocina y Bodega',
  },
};

export const SAMPLE_PHOTO_LIST: SamplePhotoSpec[] = Object.values(SAMPLE_PHOTOS);

// Graceful fallback mapping for any previously saved ig:* photo identifiers
const LEGACY_PHOTO_MAP: Record<string, SamplePhotoSpec> = {
  parrilla_fuego_lena: SAMPLE_PHOTOS.parrilla_fuego_lena,
  asado_chorizos_parrilla: SAMPLE_PHOTOS.asado_tira_rusa,
  braseros_mesa_familiar: SAMPLE_PHOTOS.brasero_mesa,
  carro_vino_tannat: SAMPLE_PHOTOS.bodega_tannat_pastas,
  salon_milanesas_familia: SAMPLE_PHOTOS.milanesa_napolitana,
  patio_nocturno_luces: SAMPLE_PHOTOS.bodega_tannat_pastas,
  espalda_camiseta_parrillero: SAMPLE_PHOTOS.parrilla_fuego_lena,
};

export function resolveSampleSpec(image: string): SamplePhotoSpec | null {
  if (!image) return null;
  if (image.startsWith('sample:')) {
    const key = image.slice(7);
    return SAMPLE_PHOTOS[key] || null;
  }
  if (image.startsWith('ig:')) {
    const key = image.slice(3);
    return LEGACY_PHOTO_MAP[key] || SAMPLE_PHOTOS.parrilla_fuego_lena;
  }
  return null;
}

interface SamplePhotoProps {
  spec: SamplePhotoSpec;
  className?: string;
  imgClassName?: string;
  onClick?: () => void;
}

export const SamplePhoto: React.FC<SamplePhotoProps> = ({
  spec,
  className = '',
  imgClassName = '',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-[#1D1714] ${onClick ? 'cursor-pointer group' : ''} ${className}`}
    >
      <img
        src={spec.src}
        alt={spec.title}
        loading="lazy"
        className={`w-full h-full object-cover transition-transform duration-500 ${
          onClick ? 'group-hover:scale-105' : ''
        } ${imgClassName}`}
      />
    </div>
  );
};

interface DishImageProps {
  image: string;
  alt: string;
  className?: string;
}

export const DishImage: React.FC<DishImageProps> = ({ image, alt, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [image]);

  const sampleSpec = resolveSampleSpec(image);
  if (sampleSpec) {
    return (
      <div className={`relative overflow-hidden bg-[#1D1714] ${className}`}>
        <img
          src={sampleSpec.src}
          alt={alt}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  if (image && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#1D1714] ${className}`}>
        <img
          src={image}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#241C18] flex flex-col items-center justify-center p-4 text-center ${className}`}
    >
      <UtensilsCrossed className="w-7 h-7 text-[#8C7E72]" strokeWidth={1.5} />
    </div>
  );
};

export const InstagramLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2.5" y="2.5" width="19" height="19" rx="5.2" />
    <circle cx="12" cy="12" r="4.3" />
    <circle cx="17.4" cy="6.6" r="1.05" fill="currentColor" stroke="none" />
  </svg>
);

export const WhatsAppLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L0 24l6.32-1.66a11.86 11.86 0 0 0 5.74 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.75.98 1-3.66-.24-.38a9.87 9.87 0 0 1-1.52-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.9 7c0 5.46-4.44 9.89-9.88 9.89Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.18-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
  </svg>
);

interface EmblemProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'header' | 'header-mobile' | 'custom';
  className?: string;
}

export const LosHermanosEmblem: React.FC<EmblemProps> = ({ size = 'md', className = '' }) => {
  const curveId = React.useId();
  const dims = {
    xs: 'w-9 h-9',
    sm: 'w-11 h-11',
    md: 'w-16 h-16',
    lg: 'w-28 h-28 sm:w-32 sm:h-32',
    header: 'w-[58px] h-[58px]',
    'header-mobile': 'w-11 h-11',
    custom: '',
  }[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full bg-[#0E0B0A] border border-[rgba(255,248,238,0.14)] select-none shrink-0 ${dims} ${className}`}
      title="Restaurante y Parrillada Los Hermanos"
    >
      <svg
        viewBox="0 0 240 240"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Emblema oficial Los Hermanos"
      >
        <circle cx="120" cy="120" r="116" fill="#0B0A09" />
        <path
          d="M 28 106 A 94 94 0 0 1 212 106"
          stroke="#C84B1C"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 39 106 A 83 83 0 0 1 201 106"
          stroke="#C84B1C"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M 38 158 A 90 90 0 0 0 202 158"
          stroke="#C84B1C"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 48 158 A 80 80 0 0 0 192 158"
          stroke="#C84B1C"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.85"
        />
        <line x1="24" y1="108" x2="86" y2="108" stroke="#C84B1C" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="154" y1="108" x2="216" y2="108" stroke="#C84B1C" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="36" y1="156" x2="204" y2="156" stroke="#C84B1C" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M120 18 C126 36, 146 44, 144 68 C154 60, 160 48, 158 38 C170 54, 174 78, 160 98 C164 86, 160 76, 154 72 C158 86, 150 102, 138 106 L102 106 C86 100, 78 82, 84 64 C88 72, 92 76, 94 78 C86 60, 96 38, 120 18 Z"
          fill="#C84B1C"
        />
        <path
          d="M121 30 C125 44, 138 52, 137 70 C144 64, 148 56, 147 48 C155 60, 156 78, 146 94 L96 94 C88 82, 92 64, 102 52 C100 60, 103 66, 106 68 C102 54, 108 42, 121 30 Z"
          fill="#A83217"
        />
        <circle cx="120" cy="82" r="24" fill="#C84B1C" stroke="#0B0A09" strokeWidth="3" />
        <g stroke="#F5EFE6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="133" y1="95" x2="112" y2="74" />
          <rect
            x="103"
            y="65"
            width="11"
            height="13"
            rx="1.5"
            transform="rotate(-45 108.5 71.5)"
            fill="#C84B1C"
            stroke="#F5EFE6"
            strokeWidth="2.2"
          />
          <line x1="107" y1="95" x2="127" y2="75" />
          <path d="M125 71 L131 65 M129 75 L135 69 M124 72 C126 70, 130 74, 128 76" />
        </g>
        <text
          x="120"
          y="143"
          textAnchor="middle"
          fill="#F5EFE6"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="700"
          fontSize="26"
          letterSpacing="-0.5"
        >
          LOS HERMANOS
        </text>
        <text
          x="120"
          y="174"
          textAnchor="middle"
          fill="#F5EFE6"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="600"
          fontSize="11.5"
          letterSpacing="1.2"
        >
          RESTAURANTE
        </text>
        <text
          x="120"
          y="185"
          textAnchor="middle"
          fill="#C99A45"
          fontFamily="Fraunces, Georgia, serif"
          fontStyle="italic"
          fontWeight="600"
          fontSize="10"
        >
          y
        </text>
        <path id={curveId} d="M 68 188 Q 120 208 172 188" fill="transparent" />
        <text
          fill="#F5EFE6"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="600"
          fontSize="11"
          letterSpacing="1.4"
        >
          <textPath href={`#${curveId}`} startOffset="50%" textAnchor="middle">
            PARRILLADA
          </textPath>
        </text>
      </svg>
    </div>
  );
};
