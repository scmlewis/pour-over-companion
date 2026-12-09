import { describe, it, expect } from 'vitest';
import { scaleRecipeSteps, translateGrindOffset } from '../recipeScaling';
import { RecipeStep } from '../../types';

const sampleSteps: RecipeStep[] = [
  { type: 'bloom', durationSec: 40, pourDurationSec: 15, label: 'Bloom', targetWeight: 50, waterToAdd: 50 },
  { type: 'pour', durationSec: 45, pourDurationSec: 25, label: 'Pour 1', targetWeight: 165, waterToAdd: 115 },
  { type: 'pour', durationSec: 45, pourDurationSec: 20, label: 'Pour 2', targetWeight: 280, waterToAdd: 115 },
  { type: 'drawdown', durationSec: 35, pourDurationSec: 0, label: 'Drawdown', targetWeight: 280, waterToAdd: 0 },
];

describe('scaleRecipeSteps', () => {
  it('scales targetWeight and waterToAdd proportionally and lands cleanly on targetWater', () => {
    const scaled = scaleRecipeSteps(sampleSteps, 280, 252);
    expect(scaled[0].targetWeight).toBe(45);
    expect(scaled[0].waterToAdd).toBe(45);
    expect(scaled[1].targetWeight).toBe(149);
    expect(scaled[1].waterToAdd).toBe(104);
    expect(scaled[2].targetWeight).toBe(252);
    expect(scaled[2].waterToAdd).toBe(103);
    expect(scaled[3].targetWeight).toBe(252);
    expect(scaled[3].waterToAdd).toBe(0);
  });

  it('applies bloomSecOffset only to bloom steps and clamps to >= 15s', () => {
    const extended = scaleRecipeSteps(sampleSteps, 280, 280, 10);
    expect(extended[0].durationSec).toBe(50);
    expect(extended[1].durationSec).toBe(45);

    const clamped = scaleRecipeSteps(sampleSteps, 280, 280, -35);
    expect(clamped[0].durationSec).toBe(15);
  });

  it('does not mutate the original steps array', () => {
    const scaled = scaleRecipeSteps(sampleSteps, 280, 300, 10);
    expect(scaled).not.toBe(sampleSteps);
    expect(sampleSteps[0].durationSec).toBe(40);
    expect(sampleSteps[2].targetWeight).toBe(280);
  });
});

describe('translateGrindOffset', () => {
  it('moves finer and coarser along the ladder and clamps at bounds', () => {
    expect(translateGrindOffset('中幼研磨', -1)).toBe('細研磨');
    expect(translateGrindOffset('細研磨', -1)).toBe('細研磨');
    expect(translateGrindOffset('中研磨', 1)).toBe('中粗研磨');
    expect(translateGrindOffset('粗研磨', 2)).toBe('粗研磨');
  });

  it('leaves unknown grind labels unchanged', () => {
    expect(translateGrindOffset('24 clicks', -1)).toBe('24 clicks');
  });
});
