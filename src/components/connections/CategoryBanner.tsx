"use client";
import React from 'react';
import Image from 'next/image';

type Index = 1 | 2 | 3 | 4;

interface Props {
  index: Index;
  disabled?: boolean;
  className?: string;
  alt?: string;
}

// Renders a fixed-height banner image for hidden categories with an accessible fallback.
// Avoids CLS by reserving height; degrades gracefully to text if the image is missing.
export default function CategoryBanner({ index, disabled = false, className = '', alt }: Props) {
  const [errored, setErrored] = React.useState(false);
  const label = alt ?? `Categoría Oculta ${index}`;
  const src = `/assets/connections/categoria-oculta-${index}.webp`;

  return (
    <div
      className={`relative flex items-center justify-center select-none rounded-xl overflow-hidden shadow ${disabled ? 'opacity-80 grayscale' : ''} ${className}`}
      aria-label={label}
      role="img"
    >
      {!errored ? (
        <Image
          src={src}
          alt={label}
          fill
          sizes="(min-width:1280px) 15vw, (min-width:1024px) 20vw, (min-width:640px) 40vw, 80vw"
          className="object-contain w-full h-full [image-rendering:auto]"
          onError={() => setErrored(true)}
          priority={false}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <span className="text-white/80 font-bold tracking-wide text-sm">{label}</span>
        </div>
      )}
    </div>
  );
}
