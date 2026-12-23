const EXPENSE_FIELDS = [
  { key: 'transportExpense', label: 'Transportation' },
  { key: 'packagingExpense', label: 'Packaging' },
  { key: 'loadingExpense', label: 'Loading/Unloading' },
  { key: 'commission', label: 'Commission' },
  { key: 'otherExpenses', label: 'Other Expenses' },
];

export function estimateTransportExpense({
  distanceKm,
  quantityKg,
  vehicleType = 'mini_truck',
}) {
  const dist = Number(distanceKm);
  const qty = Number(quantityKg);
  if (!Number.isFinite(dist) || dist < 0) {
    throw new Error('Distance in km must be zero or positive.');
  }
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Quantity in kg must be a positive number.');
  }

  const rates = {
    two_wheeler: { base: 40, perKm: 6, label: 'Two-Wheeler / Auto (< 150 kg)' },
    mini_truck: { base: 180, perKm: 18, label: 'Mini Truck / Tata Ace (up to 1,500 kg)' },
    tractor: { base: 250, perKm: 22, label: 'Tractor Trolley (up to 3,000 kg)' },
    lorry: { base: 500, perKm: 32, label: 'Heavy Lorry (> 3,000 kg)' },
  };
  const profile = rates[vehicleType] || rates.mini_truck;
  const trips = Math.max(1, Math.ceil(qty / (vehicleType === 'two_wheeler' ? 150 : vehicleType === 'lorry' ? 5000 : 1500)));
  const estimatedCost = Math.round((profile.base + dist * profile.perKm) * trips);

  return {
    distanceKm: dist,
    quantityKg: qty,
    vehicleType: rates[vehicleType] ? vehicleType : 'mini_truck',
    vehicleLabel: profile.label,
    estimatedTrips: trips,
    estimatedTransportExpense: estimatedCost,
    isEstimate: true,
    note: 'Estimated round-trip/mandi freight; confirm actual carrier quote before dispatch.',
  };
}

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
    if (!m.marketName || m.sellingPricePerKg === '' || m.sellingPricePerKg === null || m.sellingPricePerKg === undefined || !Number.isFinite(price) || price < 0) {
      return {
        marketName: m.marketName || 'Unnamed Market',
        incomplete: true,
        limitation: 'Missing market name or valid selling price per kg.',
      };
    }

    const estimatedSet = new Set(Array.isArray(m.estimatedFields) ? m.estimatedFields : []);
    const expenseBreakdown = {};
    const missingExpenses = [];
    let totalExpenses = 0;

    for (const { key, label } of EXPENSE_FIELDS) {
      const raw = m[key];
      const isBlank = raw === undefined || raw === null || String(raw).trim() === '';
      if (isBlank) {
        missingExpenses.push(label);
        expenseBreakdown[key] = { label, amount: null, status: 'missing' };
      } else {
        const val = Number(raw);
        if (!Number.isFinite(val) || val < 0) {
          return {
            marketName: m.marketName,
            incomplete: true,
            limitation: `Invalid negative or non-numeric value for ${label}.`,
          };
        }
        totalExpenses += val;
        expenseBreakdown[key] = {
          label,
          amount: Number(val.toFixed(2)),
          status: estimatedSet.has(key) ? 'estimated' : 'provided',
        };
      }
    }

    const grossRevenue = qty * price;
    const estimatedNetReturn = grossRevenue - totalExpenses;
    const netReturnPerKg = estimatedNetReturn / qty;

    return {
      marketName: m.marketName,
      distanceKm: m.distanceKm ?? null,
      dataFreshness: m.dataFreshness || 'User input',
      minQuantityKg: m.minQuantityKg ?? null,
      sellingPricePerKg: price,
      grossRevenue: Number(grossRevenue.toFixed(2)),
      expenseBreakdown,
      missingExpenses,
      hasMissingExpenses: missingExpenses.length > 0,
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
  let explanation = runnerUp
    ? `${best.marketName} is recommended with an estimated net return of ₹${best.estimatedNetReturn.toLocaleString()} (₹${best.netReturnPerKg}/kg), which is ₹${runnerUp.differenceFromBest.toLocaleString()} higher than ${runnerUp.marketName} after deducting entered expenses.`
    : `${best.marketName} is recommended with an estimated net return of ₹${best.estimatedNetReturn.toLocaleString()} (₹${best.netReturnPerKg}/kg).`;

  if (best.hasMissingExpenses) {
    explanation += ` Note: ${best.missingExpenses.join(', ')} were not provided and are excluded from total expenses.`;
  }

  return {
    quantityKg: qty,
    recommended: rankedMarkets[0],
    rankedMarkets,
    incompleteMarkets: incomplete,
    explanation,
  };
}
