import { RecipeStep } from '../types';

export const GRIND_LADDER = [
  '細研磨',
  '中幼研磨',
  '中研磨',
  '中粗研磨',
  '粗研磨',
] as const;

export function translateGrindOffset(grind: string, offset: number): string {
  const idx = GRIND_LADDER.indexOf(grind as (typeof GRIND_LADDER)[number]);
  if (idx === -1) return grind;
  const next = Math.min(GRIND_LADDER.length - 1, Math.max(0, idx + offset));
  return GRIND_LADDER[next];
}

export function scaleRecipeSteps(
  steps: RecipeStep[],
  baseWater: number,
  targetWater: number,
  bloomSecOffset = 0,
): RecipeStep[] {
  const scale = baseWater > 0 && targetWater > 0 ? targetWater / baseWater : 1;
  const shouldScale = Math.abs(scale - 1) > 0.001;

  let prevTargetWeight = 0;

  return steps.map((step) => {
    const nextStep: RecipeStep = { ...step };

    if (bloomSecOffset !== 0 && step.type === 'bloom') {
      nextStep.durationSec = Math.max(15, (step.durationSec || 30) + bloomSecOffset);
    }

    if (shouldScale && typeof step.targetWeight === 'number') {
      const isAtBaseTotal = Math.abs(step.targetWeight - baseWater) <= 1;
      const scaledTarget = isAtBaseTotal
        ? Math.round(targetWater)
        : Math.max(prevTargetWeight, Math.round(step.targetWeight * scale));

      nextStep.targetWeight = scaledTarget;
      if (typeof step.waterToAdd === 'number') {
        nextStep.waterToAdd = step.waterToAdd === 0 ? 0 : Math.max(0, scaledTarget - prevTargetWeight);
      }
      prevTargetWeight = scaledTarget;
    } else if (typeof step.targetWeight === 'number') {
      prevTargetWeight = step.targetWeight;
    }

    return nextStep;
  });
}
