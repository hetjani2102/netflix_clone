import React from "react";

/**
 * Custom VeloxPlay vector emblem + wordmark.
 */
function BrandLogo({ className = "ott_logo" }) {
  return (
    <span className={className}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="brand_logo_mark"
      >
        <defs>
          <linearGradient id="vpLogoGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E50914" />
            <stop offset="100%" stopColor="#FF3B47" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="58" height="58" rx="15" fill="#12141E" stroke="url(#vpLogoGrad)" strokeWidth="3.5" />
        <path d="M18 19L30 45L36.5 32L48 25.5L18 19Z" fill="url(#vpLogoGrad)" />
        <path d="M35 32L48 45L42.5 28L35 32Z" fill="#FB7185" opacity="0.92" />
      </svg>
      <span>
        <span className="logo_accent">VELOX</span> PLAY
      </span>
    </span>
  );
}

export default BrandLogo;
