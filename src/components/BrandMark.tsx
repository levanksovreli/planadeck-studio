import React from 'react';

interface BrandMarkProps {
  size?: number;
  showContainer?: boolean;
  className?: string;
}

export function BrandMark({
  size = 28,
  showContainer = true,
  className = '',
}: BrandMarkProps) {
  return (
    <img
      src="/brand-icon.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain ${
        showContainer
          ? 'rounded-md dark:ring-1 dark:ring-white/10'
          : 'rounded-sm'
      } ${className}`}
    />
  );
}
