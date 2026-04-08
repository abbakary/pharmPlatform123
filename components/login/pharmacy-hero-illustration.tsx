/** Flat vector-style scene: pharmacy, staff, customer, delivery — matches MediCare login hero */
export function PharmacyHeroIllustration({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 480 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <ellipse cx="240" cy="320" rx="200" ry="24" fill="white" fillOpacity="0.12" />
      {/* Buildings */}
      <rect x="48" y="140" width="56" height="120" rx="4" fill="white" fillOpacity="0.2" />
      <rect x="56" y="168" width="12" height="16" rx="1" fill="white" fillOpacity="0.35" />
      <rect x="76" y="168" width="12" height="16" rx="1" fill="white" fillOpacity="0.35" />
      <rect x="56" y="192" width="12" height="16" rx="1" fill="white" fillOpacity="0.35" />
      <rect x="376" y="120" width="64" height="140" rx="4" fill="white" fillOpacity="0.18" />
      <rect x="388" y="148" width="14" height="18" rx="1" fill="white" fillOpacity="0.3" />
      <rect x="410" y="148" width="14" height="18" rx="1" fill="white" fillOpacity="0.3" />
      {/* Palm */}
      <path
        d="M400 200 Q420 160 430 200 Q425 220 400 230 Z"
        fill="white"
        fillOpacity="0.25"
      />
      {/* Pharmacy shop */}
      <rect x="168" y="120" width="144" height="140" rx="6" fill="white" fillOpacity="0.95" />
      <rect x="180" y="200" width="48" height="60" rx="2" fill="#155EEF" fillOpacity="0.35" />
      <rect x="240" y="200" width="60" height="44" rx="2" fill="#155EEF" fillOpacity="0.2" />
      <rect x="188" y="136" width="28" height="36" rx="2" fill="#155EEF" fillOpacity="0.15" />
      <rect x="224" y="136" width="28" height="36" rx="2" fill="#155EEF" fillOpacity="0.15" />
      <rect x="260" y="136" width="28" height="36" rx="2" fill="#155EEF" fillOpacity="0.15" />
      {/* Green cross */}
      <rect x="228" y="88" width="24" height="8" rx="2" fill="#12B76A" />
      <rect x="236" y="80" width="8" height="24" rx="2" fill="#12B76A" />
      {/* Pharmacist inside */}
      <circle cx="252" cy="176" r="14" fill="#155EEF" fillOpacity="0.45" />
      <rect x="242" y="188" width="20" height="32" rx="4" fill="white" />
      {/* Customer */}
      <circle cx="200" cy="248" r="12" fill="#101828" fillOpacity="0.35" />
      <rect x="192" y="258" width="16" height="28" rx="3" fill="#155EEF" fillOpacity="0.6" />
      <rect x="214" y="252" width="20" height="14" rx="2" fill="#F79009" fillOpacity="0.9" />
      {/* Scooter delivery */}
      <ellipse cx="340" cy="288" rx="36" ry="10" fill="#101828" fillOpacity="0.2" />
      <rect x="312" y="248" width="52" height="28" rx="6" fill="#12B76A" fillOpacity="0.85" />
      <circle cx="324" cy="284" r="10" fill="#101828" fillOpacity="0.5" />
      <circle cx="352" cy="284" r="10" fill="#101828" fillOpacity="0.5" />
      <circle cx="338" cy="232" r="11" fill="#101828" fillOpacity="0.35" />
      <rect x="330" y="242" width="16" height="22" rx="2" fill="#155EEF" fillOpacity="0.7" />
      <rect x="348" y="248" width="18" height="14" rx="2" fill="white" fillOpacity="0.9" />
      {/* Clouds */}
      <ellipse cx="100" cy="72" rx="36" ry="14" fill="white" fillOpacity="0.35" />
      <ellipse cx="124" cy="72" rx="28" ry="12" fill="white" fillOpacity="0.35" />
      <ellipse cx="360" cy="56" rx="40" ry="16" fill="white" fillOpacity="0.28" />
      <ellipse cx="388" cy="56" rx="26" ry="12" fill="white" fillOpacity="0.28" />
    </svg>
  );
}
