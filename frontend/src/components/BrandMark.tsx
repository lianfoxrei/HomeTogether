import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * Minimalist geometric HomeTogether monogram:
 * Solid architectural tile containing a pitched roof integrated with the letter "H" and an open doorway arch.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'h-8 w-8' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      width="32"
      height="32"
      rx="8"
      className="fill-[#1f5c4e] dark:fill-stone-100"
    />
    {/* Pitched roof seamlessly framing the H monogram */}
    <path
      d="M6.5 15.25L16 7.75L25.5 15.25"
      className="stroke-[#f8f6f2] dark:stroke-[#111210]"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Left & right walls forming the H pillars */}
    <path
      d="M10.25 13V23.5M21.75 13V23.5"
      className="stroke-[#f8f6f2] dark:stroke-[#111210]"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Warm hearth crossbar & open arch doorway */}
    <path
      d="M10.25 18.25H21.75"
      className="stroke-[#f8f6f2] dark:stroke-[#111210]"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M14 23.5V20.5C14 19.4 14.9 18.5 16 18.5C17.1 18.5 18 19.4 18 20.5V23.5"
      className="fill-[#f8f6f2] dark:fill-[#111210]"
    />
  </svg>
);
