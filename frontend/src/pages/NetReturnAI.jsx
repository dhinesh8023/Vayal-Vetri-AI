import { useState } from 'react';
import { Calculator, Sparkles, CheckCircle2, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/StateViews';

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

const labels = {
  en: {
    title: 'NetReturn AI — Expense-Aware Market Recommendation',
    subtitle:
      'Compare markets by estimated net return after transport, packaging, loading, commission, and other expenses. Blank expenses are flagged as missing rather than assumed zero.',
    harvestDetails: 'Harvest Details',
    location: 'Farmer Location',
    crop: 'Crop',
    quantity: 'Quantity (kg)',
    marketsTitle: 'Markets & Expense Breakdown',
    marketsSub: 'Enter actual costs or leave blank to see missing-expense warnings',
    addMarket: 'Add Market',
    priceKg: 'Price (₹/kg)',
    transport: 'Transport (₹)',
    packaging: 'Packaging (₹)',
    loading: 'Loading (₹)',
    commission: 'Commission (₹)',
    other: 'Other (₹)',
    calculating: 'Calculating...',
    calcBtn: 'Calculate Best Net Return',
    recommendedBadge: 'Recommended Market',
    estNetReturn: 'Estimated Net Return',
    perKgNet: '/kg net',
    rankedTitle: 'Ranked Market & Expense Breakdown',
    cols: {
      rank: 'Rank',
      market: 'Market',
      gross: 'Gross Revenue',
      expenses: 'Individual Expenses',
      totalExp: 'Total Expenses',
      net: 'Estimated Net Return',
      diff: 'Diff vs Best',
    },
    missing: 'Missing',
    incomplete: 'Incomplete costs',
    best: 'Best',
    excludedTitle: 'Markets Excluded Due to Missing Required Data:',
  },
  ta: {
    title: 'NetReturn AI — செலவுகள் நீக்கிய நிகர லாபப் பரிந்துரை',
    subtitle:
      'போக்குவரத்து, பேக்கிங், ஏற்றுமதி கூலி, கமிஷன் மற்றும் பிற செலவுகளுக்குப் பிறகான நிகர லாபத்தின் அடிப்படையில் சந்தைகளை ஒப்பிடுங்கள்.',
    harvestDetails: 'அறுவடை விவரங்கள்',
    location: 'விவசாயி இடம்',
    crop: 'பயிர்',
    quantity: 'அளவு (கிலோ)',
    marketsTitle: 'சந்தைகள் & செலவு விவரங்கள்',
    marketsSub: 'உண்மையான செலவுகளை உள்ளிடவும் (வெற்று புலங்கள் விடுபட்டவையாகக் காட்டப்படும்)',
    addMarket: 'சந்தை சேர்',
    priceKg: 'விலை (₹/கி.கி)',
    transport: 'போக்குவரத்து (₹)',
    packaging: 'பேக்கிங் (₹)',
    loading: 'சுமை கூலி (₹)',
    commission: 'கமிஷன் (₹)',
    other: 'மற்றவை (₹)',
    calculating: 'கணக்கிடப்படுகிறது...',
    calcBtn: 'சிறந்த நிகர லாபத்தைக் கணக்கிடு',
    recommendedBadge: 'பரிந்துரைக்கப்பட்ட சந்தை',
    estNetReturn: 'மதிப்பிடப்பட்ட நிகர லாபம்',
    perKgNet: '/கி.கி நிகரம்',
    rankedTitle: 'சந்தை தரவரிசை & செலவு பகுப்பாய்வு',
    cols: {
      rank: 'தரவரிசை',
      market: 'சந்தை',
      gross: 'மொத்த வருமானம்',
      expenses: 'செலவு விவரம்',
      totalExp: 'மொத்த செலவு',
      net: 'மதிப்பிடப்பட்ட நிகர லாபம்',
      diff: 'வேறுபாடு',
    },
    missing: 'விடுபட்டது',
    incomplete: 'முழுமையற்ற செலவு',
    best: 'சிறந்தது',
    excludedTitle: 'தேவையான தரவு இல்லாததால் விலக்கப்பட்ட சந்தைகள்:',
  },
};

export function NetReturnAI() {
  const { lang } = useLanguage();
  const txt = labels[lang];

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
      const data = await apiClient.post(
        '/net-return/calculate',
        { location, crop, quantityKg: Number(quantityKg), markets },
        { skipAuth: true }
      );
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
          <span>{txt.title}</span>
        </h1>
        <p className="mt-1 text-sm text-stone-500">{txt.subtitle}</p>
      </div>

      <form onSubmit={handleCalculate} className="space-y-6">
        <Card>
          <CardHeader title={txt.harvestDetails} />
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Input
              id="nr-location"
              label={txt.location}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
            <Input
              id="nr-crop"
              label={txt.crop}
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              required
            />
            <Input
              id="nr-qty"
              type="number"
              min="1"
              label={txt.quantity}
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              required
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={txt.marketsTitle}
            subtitle={txt.marketsSub}
            action={
              <Button type="button" variant="outline" size="sm" onClick={addMarket}>
                <Plus className="h-4 w-4" />
                <span>{txt.addMarket}</span>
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
                    className="w-full max-w-xs font-semibold text-stone-900 bg-transparent border-b border-stone-300 focus:border-agri-600 focus:outline-none"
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
                <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
                  <Input
                    label={txt.priceKg}
                    type="number"
                    min="0"
                    step="0.01"
                    value={m.sellingPricePerKg}
                    onChange={(e) => updateMarket(idx, 'sellingPricePerKg', e.target.value)}
                  />
                  <Input
                    label={txt.transport}
                    type="number"
                    min="0"
                    value={m.transportExpense}
                    onChange={(e) => updateMarket(idx, 'transportExpense', e.target.value)}
                  />
                  <Input
                    label={txt.packaging}
                    type="number"
                    min="0"
                    value={m.packagingExpense}
                    onChange={(e) => updateMarket(idx, 'packagingExpense', e.target.value)}
                  />
                  <Input
                    label={txt.loading}
                    type="number"
                    min="0"
                    value={m.loadingExpense}
                    onChange={(e) => updateMarket(idx, 'loadingExpense', e.target.value)}
                  />
                  <Input
                    label={txt.commission}
                    type="number"
                    min="0"
                    value={m.commission}
                    onChange={(e) => updateMarket(idx, 'commission', e.target.value)}
                  />
                  <Input
                    label={txt.other}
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
              <span>{loading ? txt.calculating : txt.calcBtn}</span>
            </Button>
          </CardBody>
        </Card>
      </form>

      {error && <ErrorBanner message={error} />}

      {result && result.recommended && (
        <div className="space-y-4">
          <Card className="border-agri-300 bg-agri-50 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <Badge variant="green">{txt.recommendedBadge}</Badge>
                <h2 className="text-xl font-bold text-agri-900">
                  {result.recommended.marketName}
                </h2>
                <p className="text-sm text-agri-800">{result.explanation}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-agri-700">{txt.estNetReturn}</p>
                <p className="text-3xl font-extrabold text-agri-900">
                  ₹{result.recommended.estimatedNetReturn.toLocaleString()}
                </p>
                <p className="text-xs text-agri-700">
                  ₹{result.recommended.netReturnPerKg}
                  {txt.perKgNet}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title={txt.rankedTitle} />
            <CardBody className="p-0">
              {/* Mobile Cards (< md) */}
              <div className="divide-y divide-stone-100 md:hidden">
                {result.rankedMarkets.map((m) => (
                  <div
                    key={m.marketName}
                    className={`p-4 space-y-2 ${m.isBest ? 'bg-agri-50/60' : 'bg-white'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-stone-500">#{m.rank}</span>
                        <h3 className="font-semibold text-stone-900 flex items-center gap-1.5">
                          {m.isBest && <CheckCircle2 className="h-4 w-4 text-agri-600" />}
                          {m.marketName}
                        </h3>
                        <p className="text-xs text-stone-500">
                          ₹{m.sellingPricePerKg}/kg • {m.dataFreshness}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-agri-700">
                          ₹{m.estimatedNetReturn.toLocaleString()}
                        </p>
                        <p className="text-xs text-stone-500">₹{m.netReturnPerKg}/kg</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 pt-1">
                      <div>
                        {txt.cols.gross}:{' '}
                        <strong className="text-stone-900">₹{m.grossRevenue.toLocaleString()}</strong>
                      </div>
                      <div>
                        {txt.cols.totalExp}:{' '}
                        <strong className="text-amber-700">₹{m.totalExpenses.toLocaleString()}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                    <tr>
                      <th className="px-4 py-3">{txt.cols.rank}</th>
                      <th className="px-4 py-3">{txt.cols.market}</th>
                      <th className="px-4 py-3">{txt.cols.gross}</th>
                      <th className="px-4 py-3">{txt.cols.expenses}</th>
                      <th className="px-4 py-3">{txt.cols.totalExp}</th>
                      <th className="px-4 py-3">{txt.cols.net}</th>
                      <th className="px-4 py-3">{txt.cols.diff}</th>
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
                                <span className="text-amber-700 font-medium">{txt.missing}</span>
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
                              <AlertTriangle className="h-3 w-3" /> {txt.incomplete}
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
                          {m.isBest ? txt.best : `-₹${m.differenceFromBest.toLocaleString()}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>

          {result.incompleteMarkets?.length > 0 && (
            <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">{txt.excludedTitle}</p>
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
