export function calculateMarketNetReturns({ quantityKg, markets }) {
  const qty = Number(quantityKg);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Quantity in kg must be a positive number.');
  }
  if (!Array.isArray(markets) || markets.length === 0) {
    throw new Error('At least one market is required.');
  }

  const evaluated = markets.map((m) => {
    const price = Number(m.sellingPricePerKg);
    if (!m.marketName || !Number.isFinite(price) || price < 0) {
      return {
        marketName: m.marketName || 'Unnamed Market',
        incomplete: true,
        limitation: 'Missing market name or valid selling price per kg.',
      };
    }

    const transport = Math.max(0, Number(m.transportExpense) || 0);
    const packaging = Math.max(0, Number(m.packagingExpense) || 0);
    const loading = Math.max(0, Number(m.loadingExpense) || 0);
    const commission = Math.max(0, Number(m.commission) || 0);
    const other = Math.max(0, Number(m.otherExpenses) || 0);

    const grossRevenue = qty * price;
    const totalExpenses = transport + packaging + loading + commission + other;
    const estimatedNetReturn = grossRevenue - totalExpenses;
    const netReturnPerKg = estimatedNetReturn / qty;

    return {
      marketName: m.marketName,
      distanceKm: m.distanceKm ?? null,
      dataFreshness: m.dataFreshness || 'User input',
      minQuantityKg: m.minQuantityKg ?? null,
      sellingPricePerKg: price,
      grossRevenue: Number(grossRevenue.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      estimatedNetReturn: Number(estimatedNetReturn.toFixed(2)),
      netReturnPerKg: Number(netReturnPerKg.toFixed(2)),
      incomplete: false,
    };
  });

  const complete = evaluated
    .filter((item) => !item.incomplete)
    .sort((a, b) => b.estimatedNetReturn - a.estimatedNetReturn);

  const incomplete = evaluated.filter((item) => item.incomplete);

  if (complete.length === 0) {
    return {
      recommended: null,
      rankedMarkets: [],
      incompleteMarkets: incomplete,
      explanation: 'No market has complete required information to recommend.',
    };
  }

  const best = complete[0];
  const rankedMarkets = complete.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    isBest: idx === 0,
    differenceFromBest: Number((best.estimatedNetReturn - item.estimatedNetReturn).toFixed(2)),
  }));

  const runnerUp = rankedMarkets[1];
  const explanation = runnerUp
    ? `${best.marketName} is recommended with an estimated net return of ₹${best.estimatedNetReturn.toLocaleString()} (₹${best.netReturnPerKg}/kg), which is ₹${runnerUp.differenceFromBest.toLocaleString()} higher than ${runnerUp.marketName} after deducting all expenses.`
    : `${best.marketName} is recommended with an estimated net return of ₹${best.estimatedNetReturn.toLocaleString()} (₹${best.netReturnPerKg}/kg).`;

  return {
    quantityKg: qty,
    recommended: rankedMarkets[0],
    rankedMarkets,
    incompleteMarkets: incomplete,
    explanation,
  };
}
