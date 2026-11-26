import type { RecoveryInput, RecoverySignal } from '@/types';

/**
 * First-match recovery signal per Locked decision 6.
 * energy 1–5 (1=exhausted), soreness 1–5 (1=none).
 */
export function evaluateRecovery(input: RecoveryInput): RecoverySignal {
  const energyLow = input.energy <= 2;
  const soreHigh = input.soreness >= 4;
  const hard = input.lastSessionFeltHard;
  const trendUp = input.recentVolumeTrend === 'up';

  let level: RecoverySignal['level'];
  if ((energyLow && soreHigh) || (energyLow && hard) || input.energy === 1) {
    level = 'RED';
  } else {
    const amberFlags = [input.energy <= 3, soreHigh, hard, trendUp].filter(Boolean).length;
    level = amberFlags >= 2 ? 'AMBER' : 'GREEN';
  }

  const reasons: string[] = [];
  if (level === 'RED') {
    if (input.energy === 1) reasons.push('Energy is 1/5 (exhausted)');
    if (energyLow && soreHigh) reasons.push('Low energy with high soreness');
    if (energyLow && hard) reasons.push('Low energy after a hard session');
    if (!reasons.length) reasons.push('Recovery is poor');
  } else if (level === 'AMBER') {
    if (input.energy <= 3) reasons.push('Energy is low');
    if (soreHigh) reasons.push('Soreness is high');
    if (hard) reasons.push('Last session felt hard');
    if (trendUp) reasons.push('Recent volume is trending up');
  } else {
    reasons.push('Energy and soreness look fine');
  }

  const guidance: string[] = [];
  if (level === 'RED') guidance.push('Reduce intensity or take a rest day');
  else if (level === 'AMBER') guidance.push('Consider a lighter session (reduce weight or volume)');
  else guidance.push('Proceed as planned');

  if ((input.consecutiveLowEnergy ?? 0) + (input.energy <= 2 ? 1 : 0) >= 3) {
    guidance.push('Energy has been low for several days in a row — consider consulting a healthcare professional.');
  }

  return { level, reasons, guidance };
}
