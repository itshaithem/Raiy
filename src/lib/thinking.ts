/* The AI-thinking step between the satellite scan and the 3D farm. */
import { useApp } from '../store';
import { makePlan } from './planner';

/** tonight's plan from the scanned farm goes straight onto the schedule */
function applyScanPlan() {
  const plan = makePlan(useApp.getState(), useApp.getState().aiGoal);
  useApp.setState({ aiPlan: plan.zones.map(z => ({ zone: z.zone, start: z.start, end: z.end, litres: z.litres })) });
}

/** how long the AI reasons through the scan before the 3D farm opens */
export const THINK_MS = 8000;
let tok = 0;
let finish: (() => void) | null = null;

/** Show the AI reasoning; resolves true when done (or skipped), false if cancelled. */
export function startThinking(): Promise<boolean> {
  const my = ++tok;
  useApp.setState({ thinking: true });
  return new Promise(resolve => {
    const end = (ok: boolean) => {
      clearTimeout(timer);
      finish = null;
      if (my === tok) {
        if (ok) applyScanPlan();
        useApp.setState({ thinking: false });
      }
      resolve(ok && my === tok);
    };
    const timer = setTimeout(() => end(true), THINK_MS);
    finish = () => end(true);
  });
}

/** Skip straight to the result. */
export const skipThinking = () => finish?.();

export function cancelThinking() {
  tok++;
  finish = null;
  if (useApp.getState().thinking) useApp.setState({ thinking: false });
}
