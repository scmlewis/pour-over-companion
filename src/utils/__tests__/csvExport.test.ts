import { describe, it, expect } from 'vitest';
import { buildLogsCSV } from '../db';
import { BrewLogEntry } from '../../types';

describe('buildLogsCSV', () => {
  it('prepends UTF-8 BOM, escapes quotes/commas, and neutralizes formula prefixes', () => {
    const entry: BrewLogEntry = {
      id: 'log-1',
      timestamp: '2026-12-09T10:00:00.000Z',
      recipeId: 'v60-46',
      recipeName: 'V60 "4:6", Kasuya',
      method: 'V60',
      beanName: '=SUM(A1:A2)',
      dose: 18,
      water: 280,
      ratio: '1:15.5',
      grind: '中幼研磨',
      temp: 92,
      rating: 5,
      actualWeight: 285,
      deviation: 5,
      descriptors: ['乾淨明亮', '圓潤飽滿'],
      suggestion: null,
      notes: 'Floral, "jasmine" finish',
      durationSec: 180,
    };

    const csv = buildLogsCSV([entry]);
    expect(csv.startsWith('\uFEFFTimestamp,Method,')).toBe(true);
    expect(csv).toContain('"V60 ""4:6"", Kasuya"');
    expect(csv).toContain('"\'=SUM(A1:A2)"');
    expect(csv).toContain('"\'+5"');
    expect(csv).toContain('"Floral, ""jasmine"" finish"');
  });
});
