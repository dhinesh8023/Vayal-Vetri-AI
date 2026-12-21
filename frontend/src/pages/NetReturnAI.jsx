import { useState } from 'react';
import { Calculator, Sparkles, CheckCircle2, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const initialMarkets = [
  {
    marketName: 'Market A (Local Mandi)',
    sellingPricePerKg: '20',
    transportExpense: '200',
    packagingExpense: '0',
    loadingExpense: '0',
    commission: '0',
    otherExpenses: '0',
    estimatedFields: ['transportExpense'],
    distanceKm: 12,
    dataFreshness: 'Illustrative demo',
  },
  {
    marketName: 'Market B (Regional Hub)',
    sellingPricePerKg: '25',
    transportExpense: '700',
    packagingExpense: '150',
    loadingExpense: '100',
    commission: '50',
    otherExpenses: '0',
    estimatedFields: ['transportExpense', 'packagingExpense'],
    distanceKm: 48,
    dataFreshness: 'Illustrative demo',
  },
  {
    marketName: 'Market C (District Mandi)',
    sellingPricePerKg: '23',
    transportExpense: '200',
    packagingExpense: '50',
    loadingExpense: '50',
    commission: '0',
    otherExpenses: '0',
    estimatedFields: ['transportExpense'],
    distanceKm: 22,
    dataFreshness: 'Illustrative demo',
  },
];

export function NetReturnAI() {
  const [location, setLocation] = useState('Dharmapuri');
  const [crop, setCrop] = useState('Tomato');
  const [quantityKg, setQuantityKg] = useState('500');
  const [markets, setMarkets] = useState(initialMarkets);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateMarket = (idx, field, value) => {
    setMarkets((prev) =>
      prev.map((m, i) => {
        if (i !== idx) return m;
        // Once user edits a field, remove it from estimatedFields so it is marked user-provided
        const nextEstimated = (m.estimatedFields || []).filter((f) => f !== field);
        return { ...m, [field]: value, estimatedFields: nextEstimated };
      })
    );
  };

  const addMarket = () => {
    setMarkets((prev) => [
      ...prev,
      {
        marketName: `Market ${String.fromCharCode(65 + prev.length)}`,
        sellingPricePerKg: '',
        transportExpense: '',
        packagingExpense: '',
        loadingExpense: '',
        commission: '',
        otherExpenses: '',
        estimatedFields: [],
        distanceKm: 25,
        dataFreshness: 'User input',
      },
    ]);
  };

  const removeMarket = (idx) => {
    if (markets.length <= 1) return;
    setMarkets((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/net-return/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location, crop, quantityKg: Number(quantityKg), markets }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Calculation failed');
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
          <Calculator className="h-6 w-6 text-agri-600" />
          <span>NetReturn AI — Expense-Aware Market Recommendation</span>
        </h1>
        <p className="text-sm text-stone-500">
          Compare markets by estimated net return after transport, packaging, loading, commission, and other expenses. Blank expenses are flagged as missing rather than assumed zero.
        </p>
      </div>

      <form onSubmit={handleCalculate} className="space-y-6">
        <Card>
          <CardHeader title="Harvest Details" />
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Input
              id="nr-location"
              label="Farmer Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
            <Input
              id="nr-crop"
              label="Crop"
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              required
            />
            <Input
              id="nr-qty"
              type="number"
              min="1"
              label="Quantity (kg)"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              required
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Markets & Expense Breakdown"
            subtitle="Enter actual costs or leave blank to see missing-expense warnings"
            action={
              <Button type="button" variant="outline" size="sm" onClick={addMarket}>
                <Plus className="h-4 w-4" />
                <span>Add Market</span>
              </Button>
            }
          />
          <CardBody className="space-y-4">
            {markets.map((m, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={m.marketName}
                    onChange={(e) => updateMarket(idx, 'marketName', e.target.value)}
                    className="font-semibold text-stone-900 bg-transparent border-b border-stone-300 focus:border-agri-600 focus:outline-none"
                  />
                  {markets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMarket(idx)}
                      className="text-stone-400 hover:text-red-600"
                      aria-label="Remove market"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Input
                    label="Price (₹/kg)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={m.sellingPricePerKg}
                    onChange={(e) => updateMarket(idx, 'sellingPricePerKg', e.target.value)}
                  />
                  <Input
                    label="Transport (₹)"
                    type="number"
                    min="0"
                    value={m.transportExpense}
                    onChange={(e) => updateMarket(idx, 'transportExpense', e.target.value)}
                  />
                  <Input
                    label="Packaging (₹)"
                    type="number"
                    min="0"
                    value={m.packagingExpense}
                    onChange={(e) => updateMarket(idx, 'packagingExpense', e.target.value)}
                  />
                  <Input
                    label="Loading (₹)"
                    type="number"
                    min="0"
                    value={m.loadingExpense}
                    onChange={(e) => updateMarket(idx, 'loadingExpense', e.target.value)}
                  />
                  <Input
                    label="Commission (₹)"
                    type="number"
                    min="0"
                    value={m.commission}
                    onChange={(e) => updateMarket(idx, 'commission', e.target.value)}
                  />
                  <Input
                    label="Other (₹)"
                    type="number"
                    min="0"
                    value={m.otherExpenses}
                    onChange={(e) => updateMarket(idx, 'otherExpenses', e.target.value)}
                  />
                </div>
              </div>
            ))}

            <Button type="submit" size="lg" disabled={loading}>
              <Sparkles className="h-4 w-4" />
              <span>{loading ? 'Calculating...' : 'Calculate Best Net Return'}</span>
            </Button>
          </CardBody>
        </Card>
      </form>

      {error && (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</Card>
      )}

      {result && result.recommended && (
        <div className="space-y-4">
          <Card className="border-agri-300 bg-agri-50 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <Badge variant="green">Recommended Market</Badge>
                <h2 className="text-xl font-bold text-agri-900">
                  {result.recommended.marketName}
                </h2>
                <p className="text-sm text-agri-800">{result.explanation}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-agri-700">Estimated Net Return</p>
                <p className="text-3xl font-extrabold text-agri-900">
                  ₹{result.recommended.estimatedNetReturn.toLocaleString()}
                </p>
                <p className="text-xs text-agri-700">
                  ₹{result.recommended.netReturnPerKg}/kg net
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Ranked Market & Expense Breakdown" />
            <CardBody className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Market</th>
                    <th className="px-4 py-3">Gross Revenue</th>
                    <th className="px-4 py-3">Individual Expenses</th>
                    <th className="px-4 py-3">Total Expenses</th>
                    <th className="px-4 py-3">Estimated Net Return</th>
                    <th className="px-4 py-3">Diff vs Best</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {result.rankedMarkets.map((m) => (
                    <tr key={m.marketName} className={m.isBest ? 'bg-agri-50/50' : ''}>
                      <td className="px-4 py-3 font-bold">#{m.rank}</td>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        <span className="inline-flex items-center gap-1.5">
                          {m.isBest && <CheckCircle2 className="h-4 w-4 text-agri-600" />}
                          {m.marketName}
                        </span>
                        <span className="block text-xs text-stone-500">
                          ₹{m.sellingPricePerKg}/kg • {m.dataFreshness}
                        </span>
                      </td>
                      <td className="px-4 py-3">₹{m.grossRevenue.toLocaleString()}</td>
                      <td className="px-4 py-3 text-xs space-y-0.5">
                        {Object.values(m.expenseBreakdown || {}).map((exp) => (
                          <div key={exp.label} className="flex items-center gap-1.5">
                            <span className="text-stone-600">{exp.label}:</span>
                            {exp.status === 'missing' ? (
                              <span className="text-amber-700 font-medium">Missing</span>
                            ) : (
                              <span className="font-medium text-stone-900">
                                ₹{exp.amount} ({exp.status === 'estimated' ? 'Est.' : 'User'})
                              </span>
                            )}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-amber-700 font-medium">
                        ₹{m.totalExpenses.toLocaleString()}
                        {m.hasMissingExpenses && (
                          <span className="mt-1 flex items-center gap-1 text-[11px] text-amber-700">
                            <AlertTriangle className="h-3 w-3" /> Incomplete costs
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-agri-700">
                        ₹{m.estimatedNetReturn.toLocaleString()}
                        <span className="block text-xs font-normal text-stone-500">
                          ₹{m.netReturnPerKg}/kg
                        </span>
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {m.isBest ? 'Best' : `-₹${m.differenceFromBest.toLocaleString()}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>

          {result.incompleteMarkets?.length > 0 && (
            <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Markets Excluded Due to Missing Required Data:</p>
              <ul className="mt-1 list-disc pl-5 text-xs">
                {result.incompleteMarkets.map((inc) => (
                  <li key={inc.marketName}>
                    {inc.marketName}: {inc.limitation}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
