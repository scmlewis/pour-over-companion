import { describe, it, expect } from 'vitest';
import { evaluateTaste, getDescriptorList, EvaluationResult } from '../evaluator';

describe('getDescriptorList', () => {
  it('returns 10 bilingual descriptors', () => {
    const list = getDescriptorList();
    expect(list).toHaveLength(10);
    expect(list).toContain('偏酸 (Sour / Sharp)');
    expect(list).toContain('圓潤飽滿 (Balanced & Sweet)');
  });
});

describe('evaluateTaste', () => {
  describe('under-extraction (sour/sharp/hollow)', () => {
    it('returns grind finer + temp up + bloom extension for sour', () => {
      const result = evaluateTaste(['偏酸 (Sour / Sharp)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust.grindOffset).toBe(-1);
      expect(result!.adjust.tempOffset).toBe(2);
      expect(result!.adjust.bloomSecOffset).toBe(10);
    });

    it('returns same adjustment for under-extracted descriptor', () => {
      const result = evaluateTaste(['尖銳 (Under-extracted)'], 'zh');
      expect(result).not.toBeNull();
      expect(result!.adjust.grindOffset).toBe(-1);
    });

    it('returns same adjustment for hollow descriptor', () => {
      const result = evaluateTaste(['空洞無甜 (Hollow)'], 'zh');
      expect(result).not.toBeNull();
      expect(result!.adjust.grindOffset).toBe(-1);
    });

    it('returns English text when lang is en', () => {
      const result = evaluateTaste(['偏酸 (Sour / Sharp)'], 'en');
      expect(result!.text).toContain('finer');
    });

    it('returns Chinese text when lang is zh', () => {
      const result = evaluateTaste(['偏酸 (Sour / Sharp)'], 'zh');
      expect(result!.text).toContain('研磨度');
    });
  });

  describe('over-extraction (bitter/astringent/roasty)', () => {
    it('returns grind coarser + temp down for bitter', () => {
      const result = evaluateTaste(['偏苦 (Bitter / Harsh)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust.grindOffset).toBe(1);
      expect(result!.adjust.tempOffset).toBe(-2);
    });

    it('returns same adjustment for astringent', () => {
      const result = evaluateTaste(['澀口 (Astringent / Dry)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust.grindOffset).toBe(1);
    });

    it('returns same adjustment for roasty', () => {
      const result = evaluateTaste(['厚重焦苦 (Roasty / Muddy)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust.grindOffset).toBe(1);
    });
  });

  describe('weak/watery', () => {
    it('returns ratio + dose adjustment for weak', () => {
      const result = evaluateTaste(['偏淡 (Weak / Thin)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust.ratio).toBe('1:15');
      expect(result!.adjust.doseOffset).toBe(1);
    });

    it('returns same adjustment for watery', () => {
      const result = evaluateTaste(['水感過重 (Watery)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust.ratio).toBe('1:15');
    });
  });

  describe('balanced (no problem descriptors)', () => {
    it('returns balanced message for clean & bright', () => {
      const result = evaluateTaste(['乾淨明亮 (Clean & Bright)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust).toEqual({});
      expect(result!.text).toContain('balanced');
    });

    it('returns balanced message for balanced & sweet', () => {
      const result = evaluateTaste(['圓潤飽滿 (Balanced & Sweet)'], 'en');
      expect(result).not.toBeNull();
      expect(result!.adjust).toEqual({});
    });
  });

  describe('edge cases', () => {
    it('returns null for empty array', () => {
      expect(evaluateTaste([])).toBeNull();
    });

    it('returns null for undefined/null input', () => {
      expect(evaluateTaste(null as any)).toBeNull();
      expect(evaluateTaste(undefined as any)).toBeNull();
    });

    it('handles multiple descriptors (first match wins)', () => {
      const result = evaluateTaste(['偏酸 (Sour / Sharp)', '偏苦 (Bitter / Harsh)'], 'en');
      expect(result).not.toBeNull();
      // Sour is checked first in the if-chain, so sour rules apply
      expect(result!.adjust.grindOffset).toBe(-1);
    });

    it('defaults to zh when lang not specified', () => {
      const result = evaluateTaste(['偏酸 (Sour / Sharp)']);
      expect(result!.text).toContain('研磨度');
    });
  });
});
