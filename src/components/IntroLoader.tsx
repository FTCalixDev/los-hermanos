import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LosHermanosEmblem } from './LosHermanosEmblem';

const INTRO_VIDEO_SRC =
  './assets/aistudio/Logo_animation_on_dark_background_c15fa5de__1__c48b5e2d.mp4';

interface IntroLoaderProps {
  /** Returns the currently visible header logo element (desktop or mobile) */
  getTargetLogoEl: () => HTMLElement | null;
  /** Called right before the flying logo lands so the real header logo reveals seamlessly */
  onLandingComplete: () => void;
}

interface FlightGeometry {
  startLeft: number;
  startTop: number;
  startSize: number;
  dx: number;
  dy: number;
  targetScale: number;
}

type LoaderPhase = 'playing' | 'flying' | 'done';

export const IntroLoader: React.FC<IntroLoaderProps> = ({
  getTargetLogoEl,
  onLandingComplete,
}) => {
  const [phase, setPhase] = useState<LoaderPhase>('playing');
  const [flight, setFlight] = useState<FlightGeometry | null>(null);
  const [flightStarted, setFlightStarted] = useState(false);
  const [showSkip, setShowSkip] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoBoxRef = useRef<HTMLDivElement | null>(null);
  const hasTriggeredFlight = useRef(false);

  const startFlight = useCallback(() => {
    if (hasTriggeredFlight.current) return;
    hasTriggeredFlight.current = true;

    const targetEl = getTargetLogoEl();
    if (!targetEl) {
      setPhase('done');
      onLandingComplete();
      return;
    }

    const targetRect = targetEl.getBoundingClientRect();
    const videoRect = videoBoxRef.current?.getBoundingClientRect();

    // At the end of the 4s intro video (16:9), the circular emblem rests at ~28.5% X, 50% Y
    // with diameter ~52% of the rendered video height.
    let startSize = Math.min(window.innerWidth * 0.42, 220);
    let startCenterX = window.innerWidth / 2;
    let startCenterY = window.innerHeight / 2;

    if (videoRect && videoRect.width > 0 && videoRect.height > 0) {
      // Compute the actual letterboxed 16:9 content rect inside the video element
      const videoAspect = 16 / 9;
      const boxAspect = videoRect.width / videoRect.height;
      let contentW = videoRect.width;
      let contentH = videoRect.height;
      let contentLeft = videoRect.left;
      let contentTop = videoRect.top;

      if (boxAspect > videoAspect) {
        contentW = videoRect.height * videoAspect;
        contentLeft = videoRect.left + (videoRect.width - contentW) / 2;
      } else {
        contentH = videoRect.width / videoAspect;
        contentTop = videoRect.top + (videoRect.height - contentH) / 2;
      }

      startSize = Math.max(88, Math.min(contentH * 0.56, 240));
      startCenterX = contentLeft + contentW * 0.285;
      startCenterY = contentTop + contentH * 0.5;
    }

    const startLeft = startCenterX - startSize / 2;
    const startTop = startCenterY - startSize / 2;

    const targetCenterX = targetRect.left + targetRect.width / 2;
    const targetCenterY = targetRect.top + targetRect.height / 2;

    const dx = targetCenterX - startCenterX;
    const dy = targetCenterY - startCenterY;
    const targetScale = targetRect.width / startSize;

    setFlight({
      startLeft,
      startTop,
      startSize,
      dx,
      dy,
      targetScale,
    });
    setPhase('flying');

    // Double rAF guarantees initial transform is painted before transitioning to header coordinates
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setFlightStarted(true);
      });
    });

    window.setTimeout(() => {
      onLandingComplete();
      setPhase('done');
    }, 760);
  }, [getTargetLogoEl, onLandingComplete]);

  // Respect prefers-reduced-motion: finish cleanly without forcing a 4s wait
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      hasTriggeredFlight.current = true;
      onLandingComplete();
      setPhase('done');
      return;
    }

    // Lock body scroll while intro plays
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const skipTimer = window.setTimeout(() => setShowSkip(true), 650);
    // Safety fallback so a slow/blocked autoplay browser can never stall on the loader
    const safetyTimer = window.setTimeout(() => {
      startFlight();
    }, 4600);

    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.play().catch(() => {
        // Autoplay blocked by browser policy -> transition smoothly after a brief beat
        window.setTimeout(() => startFlight(), 600);
      });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(skipTimer);
      window.clearTimeout(safetyTimer);
    };
  }, [onLandingComplete, startFlight]);

  // Release body scroll lock as soon as flight begins
  useEffect(() => {
    if (phase !== 'playing') {
      document.body.style.overflow = '';
    }
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      aria-label="Animación de bienvenida Los Hermanos"
      className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-500 ease-out ${
        phase === 'flying'
          ? 'bg-[#13100A]/0 pointer-events-none'
          : 'bg-[#13100A]'
      }`}
    >
      {/* Background curtain matched to the exact intro video background (#13100A) */}
      <div
        ref={videoBoxRef}
        className={`absolute inset-0 flex items-center justify-center bg-[#13100A] transition-opacity duration-500 ease-out ${
          phase === 'flying' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <video
          ref={videoRef}
          src={INTRO_VIDEO_SRC}
          muted
          playsInline
          autoPlay
          preload="auto"
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration && v.duration - v.currentTime <= 0.18) {
              startFlight();
            }
          }}
          onEnded={startFlight}
          onError={startFlight}
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 92% 90% at 50% 50%, #000 76%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 92% 90% at 50% 50%, #000 76%, transparent 100%)',
          }}
          className="w-full h-full max-w-5xl max-h-[82vh] object-contain select-none"
        />

        {showSkip && phase === 'playing' && (
          <button
            type="button"
            onClick={startFlight}
            className="fixed bottom-6 right-6 px-3.5 py-2 rounded-lg bg-[#1D1714]/80 hover:bg-[#271F1B] border border-[rgba(255,248,238,0.16)] text-xs font-medium text-[#D6CBC0] hover:text-[#F5EFE6] backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Saltar intro
          </button>
        )}
      </div>

      {/* Seamless GPU-composited logo flying from intro end-frame directly into the header logo */}
      {phase === 'flying' && flight && (
        <div
          style={{
            position: 'fixed',
            left: `${flight.startLeft}px`,
            top: `${flight.startTop}px`,
            width: `${flight.startSize}px`,
            height: `${flight.startSize}px`,
            transformOrigin: 'center center',
            transform: flightStarted
              ? `translate3d(${flight.dx}px, ${flight.dy}px, 0) scale(${flight.targetScale})`
              : 'translate3d(0, 0, 0) scale(1)',
            transition: 'transform 720ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
          className="z-[105] pointer-events-none flex items-center justify-center"
        >
          <LosHermanosEmblem
            size="custom"
            className="w-full h-full shadow-[0_10px_35px_rgba(200,75,28,0.28)]"
          />
        </div>
      )}
    </div>
  );
};
