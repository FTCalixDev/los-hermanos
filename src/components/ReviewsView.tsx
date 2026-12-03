import React from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { RestaurantConfig, Review } from '../types';

interface ReviewsViewProps {
  config: RestaurantConfig;
  reviews: Review[];
}

export const ReviewsView: React.FC<ReviewsViewProps> = ({ config, reviews }) => {
  const numericRating = parseFloat(config.googleRating) || 4.4;
  const fullStars = Math.round(numericRating);

  return (
    <div className="animate-page-enter bg-[#F5EFE6] text-[#1F1916] min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-16">
        {/* Prominent Google Rating Editorial Header */}
        <div className="bg-[#14100E] text-[#F5EFE6] rounded-2xl p-7 sm:p-10 mb-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-[rgba(255,248,238,0.08)]">
          <div>
            <p className="text-xs tracking-[0.14em] uppercase text-[#C99A45] font-medium mb-2">
              Google Maps · San Gregorio de Polanco
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-display text-5xl sm:text-6xl font-semibold text-[#F5EFE6] tabular-nums leading-none">
                {config.googleRating}
              </span>
              <div>
                <div className="flex items-center gap-1" aria-label={`${config.googleRating} de 5 estrellas`}>
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <Star
                      key={idx}
                      className={`w-5 h-5 ${
                        idx <= fullStars
                          ? 'fill-[#C99A45] text-[#C99A45]'
                          : 'text-[#4A3F38]'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-[#A39689] mt-1.5 tabular-nums">
                  {config.googleReviewCount} reseñas verificadas de clientes
                </p>
              </div>
            </div>
          </div>

          <a
            href={config.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 rounded-lg bg-[#C84B1C] hover:bg-[#B03F15] text-sm font-semibold text-[#F5EFE6] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Dejar mi reseña en Google Maps</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        {/* Section Title */}
        <div className="mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1916] tracking-tight">
            Lo que destacan quienes pasan por nuestra mesa
          </h1>
          <p className="text-sm text-[#6B5F55] mt-1">
            Opiniones reales sobre nuestras brasas a leña, porciones y atención familiar.
          </p>
        </div>

        {/* Clean Airy Review Grid */}
        {reviews.length === 0 ? (
          <div className="py-12 text-center bg-[#EFE7DB] rounded-2xl border border-[#DFD4C4]">
            <p className="text-sm text-[#6B5F55]">Todavía no hay reseñas destacadas cargadas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <blockquote
                key={rev.id}
                className="bg-[#EFE7DB] border border-[#DFD4C4] rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 mb-4">
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx <= Math.round(rev.rating)
                            ? 'fill-[#C99A45] text-[#C99A45]'
                            : 'text-[#CFC3B2]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm sm:text-base text-[#1F1916] leading-relaxed mb-6">
                    “{rev.quote}”
                  </p>
                </div>

                <footer className="pt-4 border-t border-[#DFD4C4]">
                  <p className="font-display font-semibold text-sm text-[#1F1916]">{rev.author}</p>
                  <p className="text-xs text-[#6B5F55] mt-0.5">
                    {rev.origin}
                    {rev.ordered ? ` · ${rev.ordered}` : ''}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
