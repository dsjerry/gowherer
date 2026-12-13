export type ReportTemplateId = 'classic' | 'compact' | 'premium';

export const REPORT_TEMPLATES: ReportTemplateId[] = ['classic', 'compact', 'premium'];

export const DEFAULT_REPORT_TEMPLATE: ReportTemplateId = 'classic';

export const REPORT_PALETTES: Record<
  ReportTemplateId,
  {
    accent: string;
    accentSoftBg: string;
    textMain: string;
    textDim: string;
    coverBg: string;
    coverAccent: string;
  }
> = {
  classic: {
    accent: '#176b58',
    accentSoftBg: '#e8f2ea',
    textMain: '#173b34',
    textDim: '#527166',
    coverBg: '#e8f2ea',
    coverAccent: '#bd6847',
  },
  compact: {
    accent: '#256f87',
    accentSoftBg: '#e6f3f6',
    textMain: '#183744',
    textDim: '#617981',
    coverBg: '#e6f3f6',
    coverAccent: '#e58b5f',
  },
  premium: {
    accent: '#926b32',
    accentSoftBg: '#f8f1e4',
    textMain: '#263b35',
    textDim: '#69786f',
    coverBg: '#263b35',
    coverAccent: '#f4ce90',
  },
};

export const REPORT_TEMPLATE_META: Record<ReportTemplateId, { nameKey: string; descKey: string }> =
  {
    classic: { nameKey: 'review.templateClassic', descKey: 'review.templateClassicDesc' },
    compact: { nameKey: 'review.templateCompact', descKey: 'review.templateCompactDesc' },
    premium: { nameKey: 'review.templatePremium', descKey: 'review.templatePremiumDesc' },
  };

export function isReportTemplateId(value: unknown): value is ReportTemplateId {
  return value === 'classic' || value === 'compact' || value === 'premium';
}
