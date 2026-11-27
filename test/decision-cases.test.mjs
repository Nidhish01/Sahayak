import test from 'node:test';
import { decisionCases, checkDecision } from '../benchmark.mjs';

for (const item of decisionCases) {
  test(item.label, () => checkDecision(item));
}
