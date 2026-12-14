import React from 'react';

export const StarIcon: React.FC<{ size?: number; tier?: 0 | 1 | 2 }> = ({
  size = 24,
  tier = 0,
}) => {
  const src =
    tier === 2
      ? './assets/star-diamond.png'
      : tier === 1
        ? './assets/star-blue.png'
        : './assets/star-gold.png';
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ objectFit: 'contain', display: 'block' }}
    />
  );
};

export const TreeIcon: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <rect x="13" y="18" width="6" height="11" rx="2" fill="#9C6644" />
    <circle cx="16" cy="13" r="10" fill="#51CF66" stroke="#2B8A3E" strokeWidth="2" />
    <circle cx="13" cy="10" r="3" fill="#B2F2BB" opacity="0.7" />
  </svg>
);

export const WaterCanIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
    <path
      d="M11 14 H23 L25 28 H9 Z"
      fill="#4DABF7"
      stroke="#1864AB"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M23 19 L31 12 L33 14 L24 23"
      fill="#74C0FC"
      stroke="#1864AB"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M11 16 C6 16 6 24 10 24"
      fill="none"
      stroke="#1864AB"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <circle cx="32" cy="18" r="2" fill="#339AF0" />
    <circle cx="30" cy="23" r="1.6" fill="#339AF0" />
  </svg>
);

export const WandIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
    <line
      x1="7"
      y1="29"
      x2="23"
      y2="13"
      stroke="#862E9C"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <polygon
      points="25,4 27,9 32,10 28,13 29,18 25,15 21,18 22,13 18,10 23,9"
      fill="#FFD43B"
      stroke="#E67700"
      strokeWidth="1.8"
    />
  </svg>
);

export const MagnetIcon: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <defs>
      <linearGradient id="magRed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FF8787" />
        <stop offset="50%" stopColor="#FA5252" />
        <stop offset="100%" stopColor="#C92A2A" />
      </linearGradient>
      <linearGradient id="magMetal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F8F9FA" />
        <stop offset="100%" stopColor="#ADB5BD" />
      </linearGradient>
    </defs>
    <path
      d="M10 12 V22 A10 10 0 0 0 30 22 V12"
      fill="none"
      stroke="#7F1D1D"
      strokeWidth="9.5"
      strokeLinecap="butt"
    />
    <path
      d="M10 12 V22 A10 10 0 0 0 30 22 V12"
      fill="none"
      stroke="url(#magRed)"
      strokeWidth="6.5"
      strokeLinecap="butt"
    />
    <rect x="5.5" y="7" width="9" height="6" rx="2" fill="url(#magMetal)" stroke="#495057" strokeWidth="1.6" />
    <rect x="25.5" y="7" width="9" height="6" rx="2" fill="url(#magMetal)" stroke="#495057" strokeWidth="1.6" />
    <polygon points="20,4 21.5,8 25,9 21.5,10.5 20,14 18.5,10.5 15,9 18.5,8" fill="#FFD43B" stroke="#E67700" strokeWidth="1" />
  </svg>
);

export const CrownIcon: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <img
    src="./assets/icon-crown.png"
    alt=""
    width={size}
    height={size}
    style={{ objectFit: 'contain', display: 'block' }}
  />
);

export const SunIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <circle cx="14" cy="14" r="6.5" fill="#FCC419" stroke="#E67700" strokeWidth="2" />
    <g stroke="#F59F00" strokeWidth="2.2" strokeLinecap="round">
      <line x1="14" y1="2" x2="14" y2="5" />
      <line x1="14" y1="23" x2="14" y2="26" />
      <line x1="2" y1="14" x2="5" y2="14" />
      <line x1="23" y1="14" x2="26" y2="14" />
      <line x1="5.5" y1="5.5" x2="7.7" y2="7.7" />
      <line x1="20.3" y1="20.3" x2="22.5" y2="22.5" />
      <line x1="22.5" y1="5.5" x2="20.3" y2="7.7" />
      <line x1="7.7" y1="20.3" x2="5.5" y2="22.5" />
    </g>
  </svg>
);

export const MoonIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <path
      d="M19.5 18.5A7.5 7.5 0 0 1 10.5 6.5a7.5 7.5 0 1 0 11 10.5 7.2 7.2 0 0 1-2 1.5z"
      fill="#FFD43B"
      stroke="#E67700"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

export const SoundIcon: React.FC<{ size?: number; muted: boolean }> = ({
  size = 22,
  muted,
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <path
      d="M5 11h5l6-5v16l-6-5H5z"
      fill="#74C0FC"
      stroke="#1864AB"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {muted ? (
      <g stroke="#FA5252" strokeWidth="2.4" strokeLinecap="round">
        <line x1="19" y1="10" x2="25" y2="18" />
        <line x1="25" y1="10" x2="19" y2="18" />
      </g>
    ) : (
      <path
        d="M19.5 10.5a5 5 0 0 1 0 7M22.5 8a8.5 8.5 0 0 1 0 12"
        fill="none"
        stroke="#1864AB"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const ResetIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <path
      d="M21 10a8 8 0 1 0 1.5 7.5"
      fill="none"
      stroke="#495057"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <polygon points="23,5 23,12 16,11" fill="#495057" />
  </svg>
);
