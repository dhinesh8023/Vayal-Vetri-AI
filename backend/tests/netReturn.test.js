import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMarketNetReturns } from '../src/services/netReturnService.js';

test('NetReturn AI ranks 500 kg Tomato markets accurately and identifies Market B', () => {
  const result = calculateMarketNetReturns({
    quantityKg: 500,
    markets: [
      {
        marketName: 'Market A',
        sellingPricePerKg: 20,
        transportExpense: 200,
        packagingExpense: 0,
        loadingExpense: 0,
        commission: 0,
        otherExpenses: 0,
      },
      {
        marketName: 'Market B',
        sellingPricePerKg: 25,
        transportExpense: 700,
        packagingExpense: 150,
        loadingExpense: 100,
        commission: 50,
        otherExpenses: 0,
        estimatedFields: ['transportExpense'],
      },
      {
        marketName: 'Market C',
        sellingPricePerKg: 23,
        transportExpense: 200,
        packagingExpense: 50,
        loadingExpense: 50,
        commission: 0,
        otherExpenses: 0,
      },
    ],
  });

  assert.equal(result.recommended.marketName, 'Market B');
  assert.equal(result.recommended.grossRevenue, 12500);
  assert.equal(result.recommended.totalExpenses, 1000);
  assert.equal(result.recommended.estimatedNetReturn, 11500);
  assert.equal(result.recommended.netReturnPerKg, 23);
  assert.equal(result.recommended.hasMissingExpenses, false);
  assert.equal(result.recommended.expenseBreakdown.transportExpense.status, 'estimated');
  assert.equal(result.recommended.expenseBreakdown.packagingExpense.status, 'provided');
  assert.equal(result.rankedMarkets[1].marketName, 'Market C');
  assert.equal(result.rankedMarkets[1].differenceFromBest, 300);
  assert.equal(result.rankedMarkets[2].marketName, 'Market A');
  assert.equal(result.rankedMarkets[2].differenceFromBest, 1700);
});

test('NetReturn AI flags blank expenses as missing instead of assuming zero', () => {
  const result = calculateMarketNetReturns({
    quantityKg: 500,
    markets: [
      { marketName: 'Dharmapuri Market', sellingPricePerKg: 24, transportExpense: 250 },
    ],
  });

  assert.equal(result.recommended.hasMissingExpenses, true);
  assert.ok(result.recommended.missingExpenses.includes('Packaging'));
  assert.equal(result.recommended.expenseBreakdown.packagingExpense.status, 'missing');
  assert.equal(result.recommended.expenseBreakdown.packagingExpense.amount, null);
  assert.match(result.explanation, /not provided/);
});

test('NetReturn AI flags incomplete or negative-expense market without recommending it', () => {
  const result = calculateMarketNetReturns({
    quantityKg: 500,
    markets: [
      { marketName: 'Incomplete Market', sellingPricePerKg: 'not-a-number' },
      { marketName: 'Negative Expense Market', sellingPricePerKg: 25, transportExpense: -50 },
      { marketName: 'Valid Market', sellingPricePerKg: 24, transportExpense: 250 },
    ],
  });

  assert.equal(result.recommended.marketName, 'Valid Market');
  assert.equal(result.incompleteMarkets.length, 2);
});

test('NetReturn AI rejects zero or negative quantity', () => {
  assert.throws(
    () => calculateMarketNetReturns({ quantityKg: 0, markets: [{ marketName: 'A', sellingPricePerKg: 20 }] }),
    /positive number/
  );
});
