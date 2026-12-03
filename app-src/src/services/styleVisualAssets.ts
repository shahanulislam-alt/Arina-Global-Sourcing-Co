// src/services/styleVisualAssets.ts
// High-resolution vector and styled SVG assets for standalone garment product CAD views and editorial on-model lifestyle visuals

export function getSvgDataUrl(svgString: string): string {
  const clean = svgString.replace(/\n\s+/g, ' ').trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(clean)}`;
}

/**
 * Generates an architectural standalone flat garment CAD product drawing
 */
export function generateStandaloneProductSvg(params: {
  styleCode: string;
  garmentName: string;
  category: string;
  primaryColor: string;
  secondaryColor?: string;
  fabricText: string;
  isKnit?: boolean;
}): string {
  const { styleCode, garmentName, category, primaryColor, secondaryColor = '#ffffff', fabricText, isKnit = true } = params;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 700" width="100%" height="100%">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fdfdfd"/>
        <stop offset="100%" stop-color="#f4f6f8"/>
      </linearGradient>
      <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${primaryColor}" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${primaryColor}"/>
      </linearGradient>
      <pattern id="knitTexture" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M2 4 Q4 1 6 4 T10 4 T14 4 M2 12 Q4 9 6 12 T10 12 T14 12" fill="none" stroke="#ffffff" stroke-width="0.75" stroke-opacity="0.25"/>
      </pattern>
      <filter id="subtleShadow" x="-5%" y="-5%" width="110%" height="110%">
        <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#0f172a" flood-opacity="0.08"/>
      </filter>
    </defs>

    <!-- Canvas Background with Technical Grid -->
    <rect width="600" height="700" fill="url(#bgGrad)"/>
    <g opacity="0.25">
      <line x1="300" y1="40" x2="300" y2="660" stroke="#0f172a" stroke-dasharray="4 4" stroke-width="0.75"/>
      <line x1="60" y1="360" x2="540" y2="360" stroke="#0f172a" stroke-dasharray="4 4" stroke-width="0.75"/>
    </g>

    <!-- Header Specs Overlay -->
    <rect x="36" y="32" width="528" height="34" rx="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
    <text x="50" y="53" font-family="monospace" font-size="11" font-weight="bold" fill="#0f172a">${styleCode}</text>
    <text x="180" y="53" font-family="sans-serif" font-size="11" font-weight="600" fill="#475569">STANDALONE APPAREL CAD SPEC · ${category.toUpperCase()}</text>
    <rect x="496" y="40" width="56" height="18" rx="4" fill="#e6f4ea"/>
    <text x="504" y="53" font-family="monospace" font-size="9" font-weight="bold" fill="#137333">IP-CLEARED</text>

    <!-- Garment Silhouette Group (Centered & High Polish) -->
    <g transform="translate(300, 360)" filter="url(#subtleShadow)">
      <!-- Torso Base -->
      <path d="M-110 -160 L-180 -100 L-145 -40 L-115 -70 L-125 150 Q0 162 125 150 L115 -70 L145 -40 L180 -100 L110 -160 Q0 -130 -110 -160 Z" 
            fill="url(#bodyGrad)" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/>
      
      <!-- Micro Texture Overlay -->
      <path d="M-110 -160 L-180 -100 L-145 -40 L-115 -70 L-125 150 Q0 162 125 150 L115 -70 L145 -40 L180 -100 L110 -160 Q0 -130 -110 -160 Z" 
            fill="url(#knitTexture)"/>

      <!-- Inner Collar & Neckline Trim -->
      <path d="M-60 -150 Q0 -115 60 -150 Q0 -165 -60 -150 Z" fill="#0f172a" fill-opacity="0.1" stroke="#1e293b" stroke-width="1.5"/>
      <path d="M-60 -150 L-35 -50 L0 -30 L35 -50 L60 -150" fill="${secondaryColor}" stroke="#1e293b" stroke-width="1.5"/>
      
      <!-- Collar Lapels / Placket -->
      <path d="M-55 -152 L-10 -75 L0 -75 L0 30 L-22 30 L-22 -85 Z" fill="${secondaryColor}" stroke="#1e293b" stroke-width="1.2"/>
      <circle cx="-11" cy="-45" r="3.5" fill="#334155" stroke="#ffffff" stroke-width="1"/>
      <circle cx="-11" cy="-15" r="3.5" fill="#334155" stroke="#ffffff" stroke-width="1"/>
      <circle cx="-11" cy="15" r="3.5" fill="#334155" stroke="#ffffff" stroke-width="1"/>

      <!-- Armhole Seams (Double Needle) -->
      <path d="M-110 -160 Q-115 -110 -115 -70" fill="none" stroke="#1e293b" stroke-width="1.2" stroke-dasharray="3 2"/>
      <path d="M110 -160 Q115 -110 115 -70" fill="none" stroke="#1e293b" stroke-width="1.2" stroke-dasharray="3 2"/>

      <!-- Sleeve Cuffs -->
      <path d="M-180 -100 L-145 -40 L-138 -45 L-173 -105 Z" fill="${secondaryColor}" stroke="#1e293b" stroke-width="1.2"/>
      <path d="M180 -100 L145 -40 L138 -45 L173 -105 Z" fill="${secondaryColor}" stroke="#1e293b" stroke-width="1.2"/>

      <!-- Bottom Hem Rib Band -->
      <path d="M-125 128 Q0 140 125 128 L125 150 Q0 162 -125 150 Z" fill="${secondaryColor}" stroke="#1e293b" stroke-width="1.4"/>
      <!-- Side Vents -->
      <line x1="-125" y1="120" x2="-125" y2="150" stroke="#1e293b" stroke-width="2.5"/>
      <line x1="125" y1="120" x2="125" y2="150" stroke="#1e293b" stroke-width="2.5"/>
    </g>

    <!-- Bottom Metadata Panel -->
    <g transform="translate(36, 590)">
      <rect width="528" height="74" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
      <circle cx="28" cy="37" r="14" fill="${primaryColor}" stroke="#cbd5e1" stroke-width="2"/>
      <text x="56" y="28" font-family="sans-serif" font-size="12" font-weight="bold" fill="#0f172a">${garmentName}</text>
      <text x="56" y="46" font-family="sans-serif" font-size="10" fill="#64748b">${fabricText}</text>
      <text x="56" y="62" font-family="monospace" font-size="9" fill="#0d9488">ARINA GLOBAL FACTORY TECHNICAL CAD · ASHULIA / DEPZ DHAKA</text>
    </g>
  </svg>`;

  return getSvgDataUrl(svg);
}

/**
 * Generates a high-fashion editorial on-model lifestyle visual
 */
export function generateEditorialModelSvg(params: {
  styleCode: string;
  garmentName: string;
  modelGender?: 'men' | 'women';
  settingTitle: string;
  primaryColor: string;
  accentColor?: string;
  seasonBadge: string;
}): string {
  const { styleCode, garmentName, modelGender = 'men', settingTitle, primaryColor, accentColor = '#e2d5c3', seasonBadge } = params;

  const isMen = modelGender === 'men';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" width="100%" height="100%">
    <defs>
      <!-- Cinematic Sunlit Sky & Architectural Background -->
      <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#d4e2dc"/>
        <stop offset="55%" stop-color="#e8ede9"/>
        <stop offset="100%" stop-color="#f6ede3"/>
      </linearGradient>
      <!-- Sun Glow -->
      <radialGradient id="sunGlow" cx="80%" cy="20%" r="65%">
        <stop offset="0%" stop-color="#fff8eb" stop-opacity="0.95"/>
        <stop offset="40%" stop-color="#faecd0" stop-opacity="0.6"/>
        <stop offset="100%" stop-color="#f6ede3" stop-opacity="0"/>
      </radialGradient>
      <!-- Architectural Sandstone Gradients -->
      <linearGradient id="stoneWall" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#c9b79c"/>
        <stop offset="100%" stop-color="#b8a283"/>
      </linearGradient>
      <linearGradient id="linenTrousers" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#e2dad0"/>
        <stop offset="100%" stop-color="#cbbfb0"/>
      </linearGradient>
      <!-- Garment Shadow -->
      <filter id="editorialShadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="4" dy="18" stdDeviation="16" flood-color="#1e293b" flood-opacity="0.16"/>
      </filter>
    </defs>

    <!-- Background Scenery -->
    <rect width="600" height="750" fill="url(#skyGrad)"/>
    <rect width="600" height="750" fill="url(#sunGlow)"/>

    <!-- Distant Architectural Arch & Mediterranean Terracotta Columns -->
    <path d="M400 120 Q500 120 500 320 L500 750 L380 750 L380 320 Q380 200 400 120 Z" fill="url(#stoneWall)" opacity="0.4"/>
    <line x1="380" y1="360" x2="600" y2="360" stroke="#b8a283" stroke-width="1.5" opacity="0.5"/>
    <circle cx="480" cy="180" r="140" fill="#ffffff" fill-opacity="0.25"/>

    <!-- Subtle Palm / Botanical Silhouette Shadow -->
    <path d="M0 80 Q90 140 140 280 Q70 200 0 160 Z M20 220 Q120 280 160 400 Q80 340 20 280 Z" fill="#4a5f52" fill-opacity="0.12"/>

    <!-- Model Figure Group -->
    <g transform="translate(300, 390)" filter="url(#editorialShadow)">
      <!-- Head & Neck with Warm Editorial Skin Tone -->
      <ellipse cx="0" cy="-210" rx="42" ry="54" fill="#d9ad8b"/>
      
      <!-- Hair Silhouette -->
      ${
        isMen
          ? '<path d="M-44 -210 Q-40 -260 0 -260 Q40 -260 44 -210 Q20 -235 0 -235 Q-20 -235 -44 -210 Z" fill="#2d221c"/>'
          : '<path d="M-46 -200 Q-50 -265 0 -265 Q50 -265 46 -200 Q60 -130 50 -80 Q35 -140 38 -190 Q-38 -190 -35 -140 Q-50 -80 -46 -200 Z" fill="#382519"/>'
      }

      <!-- Neck & Jawline -->
      <path d="M-18 -165 L-18 -115 L18 -115 L18 -165 Z" fill="#cf9f7c"/>
      <path d="M-12 -125 Q0 -115 12 -125" stroke="#ba8a67" stroke-width="2" fill="none"/>

      <!-- Trousers / Lower Garment (Relaxed High-Waist Linen) -->
      <path d="M-92 110 L-98 320 L-22 320 L-6 130 L6 130 L22 320 L98 320 L92 110 Q0 120 -92 110 Z" 
            fill="url(#linenTrousers)" stroke="#948473" stroke-width="1.5"/>
      <line x1="-6" y1="130" x2="-6" y2="300" stroke="#948473" stroke-width="1.2" stroke-dasharray="3 3"/>
      <line x1="6" y1="130" x2="6" y2="300" stroke="#948473" stroke-width="1.2" stroke-dasharray="3 3"/>

      <!-- Upper Body - Hero Garment -->
      <!-- Shoulder & Chest Volume -->
      <path d="M-115 -115 L-170 -40 L-130 30 L-95 -10 L-92 120 Q0 132 92 120 L95 -10 L130 30 L170 -40 L115 -115 Q0 -90 -115 -115 Z" 
            fill="${primaryColor}" stroke="#1e293b" stroke-width="2"/>

      <!-- Garment Shadow Fold & Drapes -->
      <path d="M-92 120 Q-30 60 -15 -40" stroke="#000000" stroke-width="1.5" stroke-opacity="0.2" fill="none"/>
      <path d="M92 120 Q30 60 15 -40" stroke="#000000" stroke-width="1.5" stroke-opacity="0.2" fill="none"/>

      <!-- Open Resort Lapel Collar -->
      <path d="M-60 -112 L-20 -20 L0 -20 L20 -20 L60 -112 Q0 -88 -60 -112 Z" fill="${accentColor}" stroke="#1e293b" stroke-width="1.5"/>
      <path d="M-20 -20 L0 50 L20 -20" stroke="#1e293b" stroke-width="1.5" fill="none"/>

      <!-- Exposed Chest / Sunlit Skin Triangle -->
      <path d="M-15 -110 L0 -35 L15 -110 Q0 -98 -15 -110 Z" fill="#cf9f7c"/>

      <!-- Arms / Hands Resting in Pocket / Relaxed Stance -->
      <path d="M-130 30 L-150 120 L-125 150 L-95 125" fill="#cf9f7c" stroke="#ba8a67" stroke-width="1.5"/>
      <path d="M130 30 L150 120 L125 150 L95 125" fill="#cf9f7c" stroke="#ba8a67" stroke-width="1.5"/>
    </g>

    <!-- Top Lookbook Header Badge -->
    <g transform="translate(32, 32)">
      <rect width="210" height="28" rx="6" fill="#1e293b" fill-opacity="0.9"/>
      <circle cx="16" cy="14" r="4" fill="#38bdf8"/>
      <text x="28" y="18" font-family="sans-serif" font-size="10" font-weight="bold" fill="#ffffff">EDITORIAL ON-MODEL LOOK</text>
      <text x="175" y="18" font-family="monospace" font-size="10" font-weight="bold" fill="#38bdf8">${seasonBadge}</text>
    </g>

    <!-- Bottom Editorial Caption Bar -->
    <g transform="translate(32, 640)">
      <rect width="536" height="76" rx="8" fill="#ffffff" fill-opacity="0.94" stroke="#e2e8f0" stroke-width="1"/>
      <text x="20" y="26" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">${garmentName}</text>
      <text x="20" y="45" font-family="sans-serif" font-size="11" fill="#475569">Location: ${settingTitle} · Commercial Retail Editorial</text>
      <text x="20" y="63" font-family="monospace" font-size="9" font-weight="bold" fill="#0f766e">CAMPAIGN PHOTOGRAPHY SPEC · ARINA GLOBAL SOURCING CO.</text>
      <rect x="440" y="22" width="76" height="32" rx="4" fill="#f1f5f9" stroke="#cbd5e1"/>
      <text x="450" y="42" font-family="monospace" font-size="10" font-weight="bold" fill="#334155">${styleCode}</text>
    </g>
  </svg>`;

  return getSvgDataUrl(svg);
}
