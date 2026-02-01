'use client';

/**
 * AdSense Component
 * 
 * Cuando tengas tu ca-pub-ID aprobado, reemplaza ADSENSE_CLIENT_ID y ADSENSE_SLOT_ID
 * con tus valores reales.
 * 
 * Mientras tanto, muestra un placeholder visual.
 */

// Tu ID de AdSense
const ADSENSE_CLIENT_ID = 'ca-pub-5600773908261141';
// TODO: Añadir slot ID cuando crees un bloque de anuncios en AdSense
const ADSENSE_SLOT_ID = '';

interface AdSenseProps {
  slot?: string;
  format?: 'vertical' | 'horizontal' | 'rectangle';
  className?: string;
}

export default function AdSense({ slot, format = 'vertical', className = '' }: AdSenseProps) {
  const isConfigured = ADSENSE_CLIENT_ID && ADSENSE_SLOT_ID;

  // Dimensiones según formato
  const dimensions = {
    vertical: 'w-[120px] min-h-[500px]',
    horizontal: 'w-full h-[90px]',
    rectangle: 'w-[300px] h-[250px]',
  };

  // Placeholder mientras no está configurado AdSense
  if (!isConfigured) {
    return (
      <div 
        className={`${dimensions[format]} ${className} bg-gradient-to-b from-amber-900/20 to-amber-950/30 border border-amber-800/30 rounded-lg flex items-center justify-center`}
      >
        <div className="text-center p-2">
          <div className="text-amber-600/40 text-[10px] font-medium tracking-wide">
            AD
          </div>
        </div>
      </div>
    );
  }

  // AdSense real cuando esté configurado
  return (
    <div className={className}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slot || ADSENSE_SLOT_ID}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

// Componente para las bandas laterales (Side Rails)
export function SideRailAds() {
  return (
    <>
      {/* Left Rail - Solo visible en pantallas muy grandes (1800px+) */}
      <div className="hidden min-[1800px]:flex fixed left-0 top-1/2 -translate-y-1/2 z-30 opacity-60 hover:opacity-90 transition-opacity">
        <AdSense format="vertical" />
      </div>
      
      {/* Right Rail - Solo visible en pantallas muy grandes (1800px+) */}
      <div className="hidden min-[1800px]:flex fixed right-0 top-1/2 -translate-y-1/2 z-30 opacity-60 hover:opacity-90 transition-opacity">
        <AdSense format="vertical" />
      </div>
    </>
  );
}
