/**
 * Illustrative demo sector benchmark medians used strictly as relative ratio reference points
 * across Financial Intelligence and Bank Financial Analysis. Not sourced external market data.
 */
export interface SectorBenchmarkCohort {
  id: string;
  label_en: string;
  label_fr: string;
  ebitdaMarginPct: number;
  revenueGrowthPct: number;
  debtToEquity: number;
  currentRatio: number;
  financialAutonomyPct: number;
  dscr: number;
  note_en: string;
  note_fr: string;
}

export const ILLUSTRATIVE_SECTOR_BENCHMARKS: SectorBenchmarkCohort[] = [
  {
    id: 'Construction SME',
    label_en: 'Construction & Infrastructure SME',
    label_fr: 'PME BTP & Infrastructures',
    ebitdaMarginPct: 10.0,
    revenueGrowthPct: 3.2,
    debtToEquity: 1.8,
    currentRatio: 1.2,
    financialAutonomyPct: 24.0,
    dscr: 1.25,
    note_en: 'Illustrative demo reference medians for asset-heavy project contractors.',
    note_fr: 'Médianes démo illustratives pour PME du bâtiment et génie civil.',
  },
  {
    id: 'Manufacturing SME',
    label_en: 'Manufacturing & Industrial SME',
    label_fr: 'PME Industrielle & Production',
    ebitdaMarginPct: 12.8,
    revenueGrowthPct: 4.1,
    debtToEquity: 1.45,
    currentRatio: 1.35,
    financialAutonomyPct: 29.0,
    dscr: 1.35,
    note_en: 'Illustrative demo reference medians for mid-cap manufacturing firms.',
    note_fr: 'Médianes démo illustratives pour entreprises industrielles.',
  },
  {
    id: 'Technology Growth',
    label_en: 'Technology & Software Growth',
    label_fr: 'Technologie & Croissance Numérique',
    ebitdaMarginPct: 14.5,
    revenueGrowthPct: 11.0,
    debtToEquity: 0.75,
    currentRatio: 1.75,
    financialAutonomyPct: 42.0,
    dscr: 1.5,
    note_en: 'Illustrative demo reference medians for B2B software and growth firms.',
    note_fr: 'Médianes démo illustratives pour sociétés technologiques B2B.',
  },
  {
    id: 'Trade & Wholesale SME',
    label_en: 'Trade, Logistics & Distribution SME',
    label_fr: 'PME Négoce, Logistique & Distribution',
    ebitdaMarginPct: 7.5,
    revenueGrowthPct: 3.8,
    debtToEquity: 1.65,
    currentRatio: 1.25,
    financialAutonomyPct: 25.0,
    dscr: 1.25,
    note_en: 'Illustrative demo reference medians for inventory-intensive distribution.',
    note_fr: 'Médianes démo illustratives pour acteurs du négoce et distribution.',
  },
  {
    id: 'Services & Consulting SME',
    label_en: 'B2B Services & Professional Advisory',
    label_fr: 'Services B2B & Conseil',
    ebitdaMarginPct: 15.0,
    revenueGrowthPct: 5.5,
    debtToEquity: 0.9,
    currentRatio: 1.6,
    financialAutonomyPct: 38.0,
    dscr: 1.45,
    note_en: 'Illustrative demo reference medians for asset-light service firms.',
    note_fr: 'Médianes démo illustratives pour sociétés de services B2B.',
  },
];

export function findSectorBenchmarkCohort(sectorOrId?: string | null): SectorBenchmarkCohort {
  if (!sectorOrId) return ILLUSTRATIVE_SECTOR_BENCHMARKS[0];
  const lower = sectorOrId.toLowerCase();
  const exact = ILLUSTRATIVE_SECTOR_BENCHMARKS.find((c) => c.id.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes('manufact') || lower.includes('industr') || lower.includes('precision') || lower.includes('clean')) {
    return ILLUSTRATIVE_SECTOR_BENCHMARKS[1];
  }
  if (lower.includes('tech') || lower.includes('software') || lower.includes('digital')) {
    return ILLUSTRATIVE_SECTOR_BENCHMARKS[2];
  }
  if (lower.includes('trade') || lower.includes('logist') || lower.includes('retail') || lower.includes('agri')) {
    return ILLUSTRATIVE_SECTOR_BENCHMARKS[3];
  }
  if (lower.includes('service') || lower.includes('consult') || lower.includes('health')) {
    return ILLUSTRATIVE_SECTOR_BENCHMARKS[4];
  }
  return ILLUSTRATIVE_SECTOR_BENCHMARKS[0];
}
