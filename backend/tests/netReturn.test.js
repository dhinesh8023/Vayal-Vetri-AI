import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMarketNetReturns } from '../src/services/netReturnService.js';

test('NetReturn AI ranks 500 kg Tomato markets accurately and identifies Market B', () => {
  const result = calculateMarketNetReturns({
    quantityKg: 500,
    markets: [
      { marketName: 'Market A', sellingPricePerKg: 20, transportExpense: 200 },
      { marketName: 'Market B', sellingPricePerKg: 25, transportExpense: 1000 },
      { marketName: 'Market C', sellingPricePerKg: 23, transportExpense: 300 },
    ],
  });

  assert.equal(result.recommended.marketName, 'Market B');
  assert.equal(result.recommended.grossRevenue, 12500);
  assert.equal(result.recommended.totalExpenses, 1000);
  assert.equal(result.recommended.estimatedNetReturn, 11500);
  assert.equal(result.recommended.netReturnPerKg, 23);
  assert.equal(result.rankedMarkets[1].marketName, 'Market C');
  assert.equal(result.rankedMarkets[1].differenceFromBest, 300);
  assert.equal(result.rankedMarkets[2].marketName, 'Market A');
  assert.equal(result.rankedMarkets[2].differenceFromBest, 1700);
});

test('NetReturn AI flags incomplete market without recommending it', () => {
  const result = calculateMarketNetReturns({
    quantityKg: 500,
    markets: [
      { marketName: 'Incomplete Market', sellingPricePerKg: 'not-a-number' },
      { marketName: 'Dharmapuri Market', sellingPricePerKg: 24, transportExpense: 250 },
    ],
  });

  assert.equal(result.recommended.marketName, 'Dharmapuri Market');
  assert.equal(result.incompleteMarkets.length, 1);
  assert.equal(result.incompleteMarkets[0].incomplete, true);
});

test('NetReturn AI rejects zero or negative quantity', () => {
  assert.throws(
    () => calculateMarketNetReturns({ quantityKg: 0, markets: [{ marketName: 'A', sellingPricePerKg: 20 }] }),
    /positive number/
  );
});
