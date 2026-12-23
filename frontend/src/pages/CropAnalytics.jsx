import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, TrendingUp, BarChart3, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorBanner, EmptyState } from '../components/ui/StateViews';

const labels = {
  en: {
    title: 'Crop Analytics & Visualizations',
    subtitle: 'Market spread comparisons, modal vs range spreads, and trend insights from live DB records.',
    selectCrop: 'Select Crop',
    loading: 'Loading crop analytics...',
    empty: 'No price records available for the selected crop.',
    highestModal: 'Highest Modal Price',
    lowestModal: 'Lowest Modal Price',
    spreadGap: 'Market Spread Gap',
    recordsCount: 'Tracked Price Points',
    barTitle: 'Min, Modal & Max Prices by Market (₹)',
    areaTitle: 'Historical Modal Price Trend (₹)',
    openNetReturn: 'Calculate NetReturn for this crop',
    openForecast: 'View AI Forecast',
  },
  ta: {
    title: 'பயிர் பகுப்பாய்வு & காட்சிப்படுத்தல்',
    subtitle: 'நேரடி தரவுகளிலிருந்து சந்தை விலை ஒப்பீடு, இடைவெளி மற்றும் விலை போக்கு வரைபடங்கள்.',
    selectCrop: 'பயிரைத் தேர்ந்தெடுக்கவும்',
    loading: 'பயிர் பகுப்பாய்வு ஏற்றப்படுகிறது...',
    empty: 'தேர்ந்தெடுக்கப்பட்ட பயிருக்கு விலை தரவு இல்லை.',
    highestModal: 'அதிகபட்ச சராசரி விலை',
    lowestModal: 'குறைந்தபட்ச சராசரி விலை',
    spreadGap: 'சந்தை விலை வேறுபாடு',
    recordsCount: 'தரவுப் புள்ளிகள்',
    barTitle: 'சந்தை வாரியான குறைந்த/சராசரி/அதிகபட்ச விலை (₹)',
    areaTitle: 'வரலாற்று விலை போக்கு (₹)',
    openNetReturn: 'இந்தப் பயிருக்கு NetReturn கணக்கிடுங்கள்',
    openForecast: 'AI விலை கணிப்பைப் பார்க்கவும்',
  },
};

export function CropAnalytics() {
  const { lang } = useLanguage();
  const txt = labels[lang];

  const [crops, setCrops] = useState([]);
  const [cropId, setCropId] = useState('');
  const [prices, setPrices] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiClient.get('/mandi/crops'), apiClient.get('/mandi/prices?limit=15')])
      .then(([cRes, pRes]) => {
        const list = cRes.crops || [];
        setCrops(list);
        const recentRows = pRes.prices || [];
        const preferred =
          list.find((c) => recentRows.some((p) => p.name_en === c.name_en)) || list[0];
        if (preferred) setCropId(String(preferred.id));
      })
      .catch((err) => setError(err.message));
  }, []);

  const fetchAnalytics = useCallback(async () => {
    if (!cropId) return;
    setLoading(true);
    setError('');
    try {
      const [pRes, hRes] = await Promise.all([
        apiClient.get(`/mandi/prices?cropId=${cropId}&limit=50`),
        apiClient.get(`/mandi/history?cropId=${cropId}`),
      ]);
      setPrices(pRes.prices || []);
      setHistory(hRes.history || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [cropId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const marketBars = useMemo(() => {
    const byMarket = new Map();
    for (const p of prices) {
      if (!byMarket.has(p.market_name)) {
        byMarket.set(p.market_name, {
          market: p.market_name.split(' ')[0],
          fullMarket: p.market_name,
          min: Number(p.min_price),
          modal: Number(p.modal_price),
          max: Number(p.max_price),
          source: p.source_name,
          isDemo: p.is_demo,
        });
      }
    }
    return Array.from(byMarket.values());
  }, [prices]);

  const stats = useMemo(() => {
    if (prices.length === 0) return null;
    const modals = prices.map((p) => Number(p.modal_price));
    const maxModal = Math.max(...modals);
    const minModal = Math.min(...modals);
    return {
      maxModal,
      minModal,
      spread: maxModal - minModal,
      unit: prices[0]?.unit || 'quintal',
    };
  }, [prices]);

  const trendSeries = useMemo(() => {
    return history.slice(-20).map((item) => ({
      date: new Date(item.source_date).toLocaleDateString(),
      price: Number(item.modal_price),
      market: item.market_name,
    }));
  }, [history]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <PieChart className="h-6 w-6 text-agri-600" />
            <span>{txt.title}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">{txt.subtitle}</p>
        </div>

        <select
          value={cropId}
          onChange={(e) => setCropId(e.target.value)}
          aria-label={txt.selectCrop}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium"
        >
          {crops.map((c) => (
            <option key={c.id} value={c.id}>
              {lang === 'ta' ? c.name_ta : c.name_en}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchAnalytics} />}

      {loading ? (
        <LoadingState message={txt.loading} />
      ) : marketBars.length === 0 ? (
        <EmptyState title={txt.empty} icon={BarChart3} />
      ) : (
        <>
          {stats && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title={txt.highestModal}
                value={`₹${stats.maxModal.toLocaleString()}`}
                trend={`per ${stats.unit}`}
                icon={TrendingUp}
              />
              <StatCard
                title={txt.lowestModal}
                value={`₹${stats.minModal.toLocaleString()}`}
                trend={`per ${stats.unit}`}
                icon={BarChart3}
              />
              <StatCard
                title={txt.spreadGap}
                value={`₹${stats.spread.toLocaleString()}`}
                trend="Cross-market variance"
                icon={PieChart}
              />
              <StatCard
                title={txt.recordsCount}
                value={String(prices.length)}
                trend={prices[0]?.source_name || 'PostgreSQL'}
                icon={BarChart3}
              />
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title={txt.barTitle}
                action={
                  marketBars.some((b) => b.isDemo) && (
                    <Badge variant="amber">{lang === 'ta' ? 'மாதிரி தரவு' : 'Demo / Sample'}</Badge>
                  )
                }
              />
              <CardBody className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={marketBars}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="market" tick={{ fontSize: 11 }} stroke="#78716c" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#78716c" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="min" name="Min" fill="#94d0a6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="modal" name="Modal" fill="#277842" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="max" name="Max" fill="#d97706" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title={txt.areaTitle} />
              <CardBody className="h-80">
                {trendSeries.length === 0 ? (
                  <EmptyState title={txt.empty} />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#78716c" />
                      <YAxis tick={{ fontSize: 11 }} stroke="#78716c" />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke="#277842"
                        fill="#c2e5cc"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardBody>
            </Card>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/net-return">
              <Button>
                <span>{txt.openNetReturn}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/forecast">
              <Button variant="outline">
                <span>{txt.openForecast}</span>
              </Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
