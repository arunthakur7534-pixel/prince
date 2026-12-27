import React, {useState} from 'react';
import {Dumbbell, Flame} from 'lucide-react';
import type {ExerciseCategory} from '../../types/gym';
import {sanitizeImageSrc} from '../../lib/utils';

interface ExerciseVisualProps {
  imageUrl?: string;
  category?: ExerciseCategory;
  alt: string;
  className?: string;
}

const DEFAULT_CATEGORY_IMAGES: Partial<Record<ExerciseCategory, string>> = {
  'Chest Workout': '/src/assets/images/ex_chest_bench_1798342520613.jpg',
  'Back Workout': '/src/assets/images/ex_back_pulldown_1798342519877.jpg',
  'Shoulder Workout': '/src/assets/images/ex_shoulder_press_1798342522482.jpg',
  'Biceps Workout': '/src/assets/images/ex_biceps_curl_1798342521221.jpg',
  'Legs Workout': '/src/assets/images/ex_legs_squat_1798342522986.jpg',
  Cardio: '/src/assets/images/ex_cardio_battle_ropes_1798342522667.jpg',
};

/**
 * Custom cohesive SVG athletic illustrations for categories beyond the 6 photo slots
 * (Triceps Workout & Abs Workout) plus graceful fallback rendering.
 */
const CategorySvgIllustration: React.FC<{category?: ExerciseCategory}> = ({category}) => {
  if (category === 'Triceps Workout') {
    return (
      <div className="relative h-full w-full bg-gradient-to-br from-[#1b1214] via-[#121316] to-[#1a160c] flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 240 160" className="h-full w-full opacity-90" aria-hidden="true">
          <defs>
            <radialGradient id="triGlow" cx="50%" cy="48%" r="45%">
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0a0a0c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="160" fill="url(#triGlow)" />
          {/* Subtle grid */}
          <path d="M0 40H240M0 80H240M0 120H240M60 0V160M120 0V160M180 0V160" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
          {/* Cable pulley & rope */}
          <line x1="120" y1="0" x2="120" y2="54" stroke="#a1a6b0" strokeWidth="3" />
          <circle cx="120" cy="56" r="6" fill="#d4a03a" />
          <path d="M118 60 Q92 92 78 118" stroke="#f4f4f6" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M122 60 Q148 92 162 118" stroke="#f4f4f6" strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="76" cy="121" r="8" fill="#dc2626" />
          <circle cx="164" cy="121" r="8" fill="#dc2626" />
          {/* Tension arcs */}
          <path d="M68 96 Q58 112 66 128" stroke="#d4a03a" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7" />
          <path d="M172 96 Q182 112 174 128" stroke="#d4a03a" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7" />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 to-transparent" />
      </div>
    );
  }

  if (category === 'Abs Workout') {
    return (
      <div className="relative h-full w-full bg-gradient-to-br from-[#19150c] via-[#121316] to-[#1a1112] flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 240 160" className="h-full w-full opacity-95" aria-hidden="true">
          <defs>
            <radialGradient id="absGlow" cx="50%" cy="50%" r="45%">
              <stop offset="0%" stopColor="#d4a03a" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0a0a0c" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="160" fill="url(#absGlow)" />
          <path d="M0 40H240M0 80H240M0 120H240M60 0V160M120 0V160M180 0V160" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
          {/* Stylized symmetrical core / abs plates */}
          <rect x="92" y="28" width="24" height="24" rx="5" fill="#1e2028" stroke="#d4a03a" strokeWidth="2" />
          <rect x="124" y="28" width="24" height="24" rx="5" fill="#1e2028" stroke="#d4a03a" strokeWidth="2" />
          <rect x="92" y="60" width="24" height="26" rx="5" fill="#1e2028" stroke="#dc2626" strokeWidth="2" />
          <rect x="124" y="60" width="24" height="26" rx="5" fill="#1e2028" stroke="#dc2626" strokeWidth="2" />
          <rect x="94" y="94" width="22" height="28" rx="6" fill="#1e2028" stroke="#d4a03a" strokeWidth="2" />
          <rect x="124" y="94" width="22" height="28" rx="6" fill="#1e2028" stroke="#d4a03a" strokeWidth="2" />
          {/* Oblique lines */}
          <path d="M74 44 L86 98" stroke="#a1a6b0" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
          <path d="M166 44 L154 98" stroke="#a1a6b0" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 to-transparent" />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-gradient-to-br from-[#19191f] via-[#121316] to-[#1d1212] flex items-center justify-center">
      {category === 'Cardio' ? (
        <Flame className="h-10 w-10 text-[#dc2626]/80" />
      ) : (
        <Dumbbell className="h-10 w-10 text-[#d4a03a]/80" />
      )}
    </div>
  );
};

export const ExerciseVisual: React.FC<ExerciseVisualProps> = ({
  imageUrl,
  category,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const resolved = imageUrl || (category ? DEFAULT_CATEGORY_IMAGES[category] : undefined);

  if (!resolved || failed) {
    return (
      <div className={`overflow-hidden ${className}`}>
        <CategorySvgIllustration category={category} />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0a0a0c] ${className}`}>
      <img
        src={sanitizeImageSrc(resolved, '')}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
    </div>
  );
};
