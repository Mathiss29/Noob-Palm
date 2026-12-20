import { getItemDef, ItemRarity } from '../data/items';

const RARITY_COLORS: Record<ItemRarity, { bg: string; border: string; accent: string }> = {
  common: { bg: '#26303d', border: '#64748b', accent: '#cbd5e1' },
  rare: { bg: '#162b4d', border: '#38bdf8', accent: '#7dd3fc' },
  epic: { bg: '#321b47', border: '#f59e0b', accent: '#fcd34d' },
};

const iconCache = new Map<string, string>();

function glyphFor(itemId: string, accent: string): string {
  switch (itemId) {
    case 'alcohol_pack':
      return `<rect x="20" y="24" width="10" height="28" rx="3" fill="#22c55e" stroke="#0f172a" stroke-width="2"/>
              <rect x="34" y="24" width="10" height="28" rx="3" fill="#16a34a" stroke="#0f172a" stroke-width="2"/>
              <rect x="22" y="14" width="6" height="11" fill="#86efac"/>
              <rect x="36" y="14" width="6" height="11" fill="#86efac"/>
              <rect x="18" y="38" width="28" height="14" rx="2" fill="#b45309"/>`;
    case 'golden_bottle':
      return `<rect x="24" y="22" width="16" height="32" rx="5" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/>
              <rect x="28" y="10" width="8" height="13" rx="2" fill="#d97706"/>
              <rect x="26" y="33" width="12" height="10" fill="#fef3c7" rx="1"/>`;
    case 'crumpled_bills':
      return `<rect x="10" y="22" width="44" height="24" rx="3" fill="#16a34a" stroke="#86efac" stroke-width="2"/>
              <rect x="14" y="18" width="40" height="22" rx="3" fill="#22c55e" stroke="#052e16" stroke-width="1.5"/>
              <circle cx="34" cy="29" r="6" fill="#dcfce7"/>
              <text x="34" y="33" text-anchor="middle" font-size="11" font-weight="bold" fill="#14532d">$</text>`;
    case 'stolen_phone':
      return `<rect x="20" y="10" width="24" height="44" rx="4" fill="#0f172a" stroke="${accent}" stroke-width="2.5"/>
              <rect x="23" y="15" width="18" height="30" rx="2" fill="#38bdf8"/>
              <circle cx="32" cy="50" r="2" fill="#94a3b8"/>`;
    case 'toolbox':
      return `<rect x="10" y="24" width="44" height="26" rx="3" fill="#dc2626" stroke="#fecaca" stroke-width="2"/>
              <path d="M22 24 v-7 h20 v7" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linejoin="round"/>
              <rect x="28" y="34" width="8" height="6" fill="#fef08a" rx="1"/>`;
    case 'premium_compressor':
      return `<rect x="12" y="22" width="40" height="24" rx="10" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/>
              <rect x="24" y="12" width="16" height="14" rx="2" fill="#334155" stroke="#94a3b8" stroke-width="2"/>
              <circle cx="42" cy="28" r="6" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
              <line x1="42" y1="28" x2="46" y2="25" stroke="#ef4444" stroke-width="2"/>
              <rect x="14" y="46" width="8" height="6" fill="#1e293b"/>
              <rect x="42" y="46" width="8" height="6" fill="#1e293b"/>`;
    case 'special_canister':
      return `<rect x="18" y="18" width="28" height="36" rx="4" fill="#eab308" stroke="#fef08a" stroke-width="2"/>
              <rect x="24" y="10" width="12" height="8" rx="2" fill="#713f12"/>
              <path d="M24 30 L32 24 L40 30 L32 46 Z" fill="#1e293b"/>`;
    case 'costume_jewelry':
      return `<circle cx="32" cy="34" r="14" fill="none" stroke="#e2e8f0" stroke-width="4"/>
              <polygon points="32,14 40,22 32,28 24,22" fill="#ec4899" stroke="#fbcfe8" stroke-width="1.5"/>`;
    case 'silver_necklace':
      return `<path d="M16 18 Q32 52 48 18" fill="none" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
              <circle cx="32" cy="40" r="7" fill="#7dd3fc" stroke="#f8fafc" stroke-width="2"/>`;
    case 'diamond_ring':
      return `<circle cx="32" cy="38" r="14" fill="none" stroke="#facc15" stroke-width="5"/>
              <polygon points="32,10 43,21 32,30 21,21" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>`;
    case 'luxury_watch':
      return `<rect x="26" y="8" width="12" height="48" rx="3" fill="#b45309"/>
              <circle cx="32" cy="32" r="14" fill="#fbbf24" stroke="#fef3c7" stroke-width="2"/>
              <circle cx="32" cy="32" r="10" fill="#0f172a"/>
              <line x1="32" y1="32" x2="32" y2="25" stroke="#fcd34d" stroke-width="2"/>
              <line x1="32" y1="32" x2="38" y2="34" stroke="#fcd34d" stroke-width="2"/>`;
    case 'rare_earrings':
      return `<circle cx="22" cy="20" r="5" fill="#fbbf24"/>
              <polygon points="22,26 29,38 22,50 15,38" fill="#c084fc" stroke="#f3e8ff" stroke-width="1.5"/>
              <circle cx="42" cy="20" r="5" fill="#fbbf24"/>
              <polygon points="42,26 49,38 42,50 35,38" fill="#c084fc" stroke="#f3e8ff" stroke-width="1.5"/>`;
    case 'raw_contraband':
      return `<rect x="10" y="14" width="44" height="36" rx="3" fill="#92400e" stroke="#f59e0b" stroke-width="2"/>
              <line x1="10" y1="26" x2="54" y2="26" stroke="#451a03" stroke-width="3"/>
              <line x1="10" y1="38" x2="54" y2="38" stroke="#451a03" stroke-width="3"/>
              <line x1="14" y1="18" x2="50" y2="46" stroke="#fbbf24" stroke-width="2"/>`;
    case 'processed_contraband':
      return `<rect x="10" y="14" width="44" height="36" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
              <rect x="20" y="24" width="24" height="16" rx="2" fill="#0ea5e9"/>
              <text x="32" y="36" text-anchor="middle" font-size="11" font-weight="bold" fill="#082f49">VIP</text>`;
    case 'collection_crate':
      return `<rect x="8" y="12" width="48" height="40" rx="4" fill="#4c1d95" stroke="#fbbf24" stroke-width="3"/>
              <polygon points="32,19 36,28 46,28 38,34 41,44 32,38 23,44 26,34 18,28 28,28" fill="#fcd34d"/>`;
    case 'ski_mask':
      return `<path d="M16 32 Q16 12 32 12 Q48 12 48 32 L46 50 Q32 54 18 50 Z" fill="#111827" stroke="#94a3b8" stroke-width="2"/>
              <ellipse cx="25" cy="30" rx="5" ry="3" fill="#fde68a"/>
              <ellipse cx="39" cy="30" rx="5" ry="3" fill="#fde68a"/>
              <ellipse cx="32" cy="42" rx="6" ry="2.5" fill="#7f1d1d"/>`;
    case 'crowbar':
      return `<path d="M14 50 L44 18 Q50 12 52 20" fill="none" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
              <path d="M14 50 L18 46" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/>`;
    case 'lockpick_kit':
      return `<rect x="12" y="18" width="40" height="30" rx="4" fill="#334155" stroke="#38bdf8" stroke-width="2"/>
              <line x1="20" y1="42" x2="26" y2="22" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>
              <line x1="32" y1="42" x2="32" y2="22" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
              <line x1="44" y1="42" x2="39" y2="22" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>`;
    case 'mini_drill':
      return `<rect x="12" y="20" width="28" height="16" rx="4" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
              <rect x="16" y="34" width="10" height="18" rx="2" fill="#1e293b"/>
              <polygon points="40,25 56,28 40,31" fill="#e2e8f0"/>`;
    case 'duffel_bag':
      return `<rect x="10" y="24" width="44" height="24" rx="8" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/>
              <path d="M22 24 Q32 10 42 24" fill="none" stroke="#0f172a" stroke-width="4"/>
              <line x1="16" y1="36" x2="48" y2="36" stroke="#0f172a" stroke-width="2"/>`;
    case 'tactical_bag':
      return `<rect x="14" y="14" width="36" height="38" rx="6" fill="#334155" stroke="#fbbf24" stroke-width="2"/>
              <rect x="20" y="22" width="24" height="12" rx="2" fill="#1e293b"/>
              <rect x="20" y="38" width="10" height="8" rx="1" fill="#475569"/>
              <rect x="34" y="38" width="10" height="8" rx="1" fill="#475569"/>`;
    case 'kevlar_vest':
      return `<path d="M18 14 L26 14 Q32 22 38 14 L46 14 L50 28 L46 50 L18 50 L14 28 Z" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
              <rect x="22" y="26" width="20" height="14" rx="2" fill="#0f172a"/>`;
    default:
      return `<circle cx="32" cy="32" r="16" fill="${accent}"/>`;
  }
}

export function getItemIconUrl(itemId: string): string {
  const cached = iconCache.get(itemId);
  if (cached) return cached;

  const def = getItemDef(itemId);
  const colors = RARITY_COLORS[def.rarity];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect x="2" y="2" width="60" height="60" rx="10" fill="${colors.bg}" stroke="${colors.border}" stroke-width="3"/>
    ${glyphFor(itemId, colors.accent)}
  </svg>`;
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  iconCache.set(itemId, url);
  return url;
}
