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
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {showContainer && (
        <rect width="256" height="256" rx="60" fill="#0B1120" />
      )}
      <rect x="48" y="52" width="44" height="152" rx="12" fill="#334155" />
      <rect x="106" y="52" width="44" height="152" rx="12" fill="#475569" />
      <rect x="164" y="52" width="44" height="152" rx="12" fill="#3B82F6" />
    </svg>
  );
}
