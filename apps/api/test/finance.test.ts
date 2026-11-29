import { describe, expect, it } from 'vitest';
import { aggregateLedger } from '../src/finance/finance.service.js';

describe('finance aggregate', () => {
  it('keeps assessed, collected, expenses and outstanding separate', () => {
    expect(aggregateLedger([{ kind: 'assessed', amount: 10000 }, { kind: 'collected', amount: 6500 }, { kind: 'expense', amount: 2000 }])).toEqual({ assessedPaise: 10000, collectedPaise: 6500, expensesPaise: 2000, outstandingPaise: 3500 });
  });
  it('does not report a negative outstanding amount when collections exceed assessment', () => {
    expect(aggregateLedger([{ kind: 'assessed', amount: 100 }, { kind: 'collected', amount: 200 }]).outstandingPaise).toBe(0);
  });
});
