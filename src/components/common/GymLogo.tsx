import React, {useState} from 'react';
import {Dumbbell} from 'lucide-react';
import {sanitizeImageSrc} from '../../lib/utils';

interface GymLogoProps {
  src?: string;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<GymLogoProps['size']>, string> = {
  xs: 'h-8 w-8',
  sm: 'h-10 w-10',
  md: 'h-12 w-12',
  lg: 'h-20 w-20',
  xl: 'h-32 w-32',
};

/**
 * Renders the user's exact uploaded RBSS Power Gym logo preserving its original
 * design, colors, typography, and aspect ratio.
 */
export const GymLogo: React.FC<GymLogoProps> = ({
  src,
  alt = 'RBSS Power Gym Official Logo',
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeImageSrc(src, '/rbss-logo.png');

  if (failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full bg-[#181a1f] border border-[#d4a03a]/40 flex items-center justify-center ${className}`}
        aria-label={alt}
      >
        <Dumbbell className="h-1/2 w-1/2 text-[#d4a03a]" />
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} shrink-0 object-contain aspect-square select-none ${className}`}
    />
  );
};
