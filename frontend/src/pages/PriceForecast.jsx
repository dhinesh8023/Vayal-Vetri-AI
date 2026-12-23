import { useState, useEffect } from 'react';
import { TrendingUp, AlertCircle, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ErrorBanner } from '../components/ui/StateViews';

const labels = {
  en: {
    title: 'AI Price Forecasting',
    subtitle: 'Statistical price estimates using chronological market history.',
    crop: 'Select Crop',
    market: 'Select Market',
    horizon: 'Forecast Period',
    days: 'Days',
    predictBtn: 'Generate Estimate',
    loading: 'Running forecasting model...',
    predictedPrice: 'Estimated Price',
    range: 'Estimated Range',
    modelInfo: 'Model Performance',
    source: 'Data Source',
    lastUpdated: 'Last Updated',
    estimateBadge: 'Statistical Estimate',
    insufficientTitle: 'Insufficient Historical Data',
    loadErr: 'Failed to load crops and markets.',
  },
  ta: {
    title: 'AI விலை கணிப்பு',
    subtitle: 'வரலாற்று சந்தை தரவுகளின் அடிப்படையில் புள்ளியியல் விலை மதிப்பீடுகள்.',
    crop: 'பயிரைத் தேர்ந்தெடுக்கவும்',
    market: 'சந்தையைத் தேர்ந்தெடுக்கவும்',
    horizon: 'கணிப்பு காலம்',
    days: 'நாட்கள்',
    predictBtn: 'மதிப்பீட்டைப் பெறுக',
    loading: 'கணிப்பு மாதிரி இயக்கப்படுகிறது...',
    predictedPrice: 'மதிப்பிடப்பட்ட விலை',
    range: 'மதிப்பிடப்பட்ட வரம்பு',
    modelInfo: 'மாதிரி செயல்திறன்',
    source: 'தரவு மூலம்',
    lastUpdated: 'கடைசி புதுப்பிப்பு',
    estimateBadge: 'புள்ளியியல் மதிப்பீடு',
    insufficientTitle: 'போதுமான வரலாற்றுத் தரவு இல்லை',
    loadErr: 'பயிர்கள் மற்றும் சந்தைகளை ஏற்ற முடியவில்லை.',
  },
};

export function PriceForecast() {
  const { lang } = useLanguage();
  const txt = labels[lang];

  const [crops, setCrops] = useState([]);
  const [markets, setMarkets] = useState([]);
  const [cropId, setCropId] = useState('');
  const [marketId, setMarketId] = useState('');
  const [horizonDays, setHorizonDays] = useState(7);
  const [result, setResult] = useState(null);
  const [demand, setDemand] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiClient.get('/mandi/crops'), apiClient.get('/mandi/markets')])
      .then(([cData, mData]) => {
        const cList = cData.crops || [];
        const mList = mData.markets || [];
        setCrops(cList);
        setMarkets(mList);
        if (cList.length > 0) setCropId(String(cList[0].id));
        if (mList.length > 0) setMarketId(String(mList[0].id));
      })
      .catch(() => setError(txt.loadErr));
  }, [txt.loadErr]);

  const handlePredict = async (e) => {
    e.preventDefault();
    if (!cropId || !marketId) return;
    setLoading(true);
    setError('');
    setResult(null);
    setDemand(null);

    try {
      const [priceRes, demandRes] = await Promise.all([
        apiClient.get(`/forecast?cropId=${cropId}&marketId=${marketId}&horizonDays=${horizonDays}`),
        apiClient
          .get(`/v1/market-intelligence/demand?cropId=${cropId}&marketId=${marketId}&horizonDays=${horizonDays}`)
          .catch(() => null),
      ]);
      setResult(priceRes);
      if (demandRes?.data) setDemand(demandRes.data);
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
          <TrendingUp className="h-6 w-6 text-agri-600" />
          <span>{txt.title}</span>
        </h1>
        <p className="text-sm text-stone-500">{txt.subtitle}</p>
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handlePredict} className="grid gap-4 sm:grid-cols-4">
            <select
              value={cropId}
              onChange={(e) => setCropId(e.target.value)}
              aria-label={txt.crop}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'ta' ? c.name_ta : c.name_en}
                </option>
              ))}
            </select>

            <select
              value={marketId}
              onChange={(e) => setMarketId(e.target.value)}
              aria-label={txt.market}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {markets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.district})
                </option>
              ))}
            </select>

            <select
              value={horizonDays}
              onChange={(e) => setHorizonDays(Number(e.target.value))}
              aria-label={txt.horizon}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value={7}>7 {txt.days}</option>
              <option value={14}>14 {txt.days}</option>
              <option value={30}>30 {txt.days}</option>
            </select>

            <Button type="submit" disabled={loading || !cropId || !marketId}>
              {loading ? txt.loading : txt.predictBtn}
            </Button>
          </form>
        </CardBody>
      </Card>

      {error && <ErrorBanner message={error} />}

      {result && result.status === 'insufficient_data' && (
        <Card className="border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber-700" />
            <div>
              <p className="font-semibold text-amber-900">{txt.insufficientTitle}</p>
              <p className="mt-1 text-sm text-amber-800">{result.message}</p>
            </div>
          </div>
        </Card>
      )}

      {result && result.status === 'ok' && (
        <Card>
          <CardHeader
            title={`${result.crop} — ${result.market}`}
            subtitle={`${result.forecast_period_days} ${txt.days}`}
            action={<Badge variant="amber">{txt.estimateBadge}</Badge>}
          />
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-agri-200 bg-agri-50 p-4">
                <p className="text-xs font-medium text-agri-700">{txt.predictedPrice}</p>
                <p className="mt-1 text-2xl font-bold text-agri-900">
                  ₹{Number(result.predicted_price).toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <p className="text-xs font-medium text-stone-500">{txt.range}</p>
                <p className="mt-1 text-lg font-semibold text-stone-900">
                  ₹{Number(result.estimated_range.low).toLocaleString()} – ₹
                  {Number(result.estimated_range.high).toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <p className="text-xs font-medium text-stone-500">{txt.modelInfo}</p>
                <p className="mt-1 text-sm font-semibold text-stone-900">
                  {result.model_performance.selected_model}
                </p>
                <p className="text-xs text-stone-500">
                  MAE: ₹{result.model_performance.mae} • RMSE: ₹{result.model_performance.rmse}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-agri-600" />
              <div>
                <p className="font-medium text-stone-800">{result.disclaimer}</p>
                <p className="mt-0.5">
                  {txt.source}: {result.data_source} • {txt.lastUpdated}: {result.last_updated_date}
                </p>
              </div>
            </div>

            {demand && demand.status === 'ok' && (
              <div className="rounded-xl border border-agri-200 bg-agri-50/50 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-agri-800">
                    {lang === 'ta' ? 'பயிர் தேவை கணிப்பு' : 'AI Crop Demand Outlook'}
                  </span>
                  <Badge variant="green">
                    {lang === 'ta' ? demand.demand_level_ta : demand.demand_level.toUpperCase()} ({demand.demand_score}/100)
                  </Badge>
                </div>
                <p className="text-sm text-stone-800">{demand.outlook}</p>
                <p className="text-xs text-stone-500">
                  Price momentum: {demand.price_momentum_pct > 0 ? '+' : ''}
                  {demand.price_momentum_pct}% • Confidence: {Math.round(demand.confidence * 100)}%
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
