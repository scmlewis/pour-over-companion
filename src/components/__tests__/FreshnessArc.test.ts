import { describe, it, expect, vi, afterEach } from 'vitest';
import { getBeanVisualTheme, getRestingDays } from '../FreshnessArc';
import { BeanInfo } from '../../types';

const baseBean: BeanInfo = {
  name: 'Test Bean',
  origin: 'Ethiopia',
  roastLevel: '淺焙 (Light)',
  process: '水洗 (Washed)',
  flavorNotes: [],
  recommendedRecipeId: 'v60-46',
};

describe('getBeanVisualTheme', () => {
  it('detects floral / berry theme', () => {
    const theme = getBeanVisualTheme({ ...baseBean, flavorNotes: ['茉莉花', '莓果'] });
    expect(theme.stampLabelEn).toBe('FLORAL');
  });

  it('detects citrus / bright theme', () => {
    const theme = getBeanVisualTheme({ ...baseBean, flavorNotes: ['柑橘', '佛手柑'] });
    expect(theme.stampLabelEn).toBe('BRIGHT');
  });

  it('detects honey / sweet theme', () => {
    const theme = getBeanVisualTheme({ ...baseBean, flavorNotes: ['白桃', '蜂蜜'] });
    expect(theme.stampLabelEn).toBe('SWEET');
  });

  it('falls back to roasty theme', () => {
    const theme = getBeanVisualTheme({ ...baseBean, flavorNotes: ['黑巧克力', '堅果'] });
    expect(theme.stampLabelEn).toBe('ROASTY');
  });
});

describe('getRestingDays', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns null when roastDate is missing or invalid', () => {
    expect(getRestingDays(undefined)).toBeNull();
    expect(getRestingDays('not-a-date')).toBeNull();
  });

  it('calculates whole days since roast and clamps future dates to 0', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));

    expect(getRestingDays('2026-12-01')).toBe(9);
    expect(getRestingDays('2026-12-15')).toBe(0);
  });
});
