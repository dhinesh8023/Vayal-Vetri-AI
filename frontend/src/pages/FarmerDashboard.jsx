import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Bell,
  Plus,
  Trash2,
  TrendingUp,
  Calculator,
  Bot,
  Handshake,
  BarChart3,
  RefreshCw,
  MapPin,
  Clock,
  CloudSun,
  PieChart,
  UserCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import {
  fetchDistrictWeather,
  findDistrictCoordinates,
  describeWeatherCode,
} from '../services/weatherService';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorBanner, EmptyState } from '../components/ui/StateViews';

const labels = {
  en: {
    welcome: 'Welcome back',
    languageLabel: 'Language',
    loading: 'Loading your farm intelligence...',
    errorTitle: 'Unable to load dashboard',
    retry: 'Retry',
    marketOverview: 'Market Overview',
    noPrices: 'No market prices available yet.',
    myCrops: 'My Crops',
    addCrop: 'Add Crop',
    noSavedCrops: 'No saved crops yet. Add a crop to track its prices.',
    priceTrends: 'Market Price Trends (₹)',
    noTrends: 'Not enough price history to plot trends yet.',
    priceAlerts: 'Price Alerts',
    targetPrice: 'Target Price (₹)',
    createAlert: 'Set Alert',
    noAlerts: 'No price alerts configured.',
    quickActions: 'Quick Actions',
    actions: {
      compare: 'Compare Markets',
      forecast: 'Price Forecast',
      netReturn: 'NetReturn AI',
      smartFarming: 'Smart Farming',
      weather: 'Weather Info',
      analytics: 'Crop Analytics',
      assistant: 'Ask AI Assistant',
      buyers: 'Find Buyers',
      profile: 'My Profile',
    },
    recentActivity: 'Recent Activity',
    noActivity: 'No recent market comparisons or NetReturn calculations yet.',
    demoBadge: 'Demo Data',
    weatherCard: 'Local District Weather',
    viewWeather: '7-Day Forecast',
    netRecLabel: 'NetReturn AI Recommendation',
    estNetReturn: 'Est. Net Return',
    customizeExpenses: 'Customize expenses',
  },
  ta: {
    welcome: 'நல்வரவு',
    languageLabel: 'மொழி',
    loading: 'உங்கள் பண்ணை தகவல்கள் ஏற்றப்படுகின்றன...',
    errorTitle: 'பலகையை ஏற்ற முடியவில்லை',
    retry: 'மீண்டும் முயற்சிக்கவும்',
    marketOverview: 'சந்தை நிலவரம்',
    noPrices: 'சந்தை விலைகள் இன்னும் இல்லை.',
    myCrops: 'என் பயிர்கள்',
    addCrop: 'பயிர் சேர்க்க',
    noSavedCrops: 'சேமிக்கப்பட்ட பயிர்கள் இல்லை. விலைகளைக் கண்காணிக்க பயிரைச் சேர்க்கவும்.',
    priceTrends: 'சந்தை விலை போக்கு (₹)',
    noTrends: 'விலை போக்கைக் காட்ட போதுமான தரவு இல்லை.',
    priceAlerts: 'விலை எச்சரிக்கைகள்',
    targetPrice: 'இலக்கு விலை (₹)',
    createAlert: 'எச்சரிக்கை அமைக்கவும்',
    noAlerts: 'விலை எச்சரிக்கைகள் எதுவும் இல்லை.',
    quickActions: 'விரைவு செயல்கள்',
    actions: {
      compare: 'சந்தைகளை ஒப்பிடு',
      forecast: 'விலை கணிப்பு',
      netReturn: 'NetReturn AI',
      smartFarming: 'ஸ்மார்ட் விவசாயம்',
      weather: 'வானிலை தகவல்',
      analytics: 'பயிர் பகுப்பாய்வு',
      assistant: 'AI உதவியாளர்',
      buyers: 'வாங்குபவர்களைக் கண்டறியவும்',
      profile: 'என் சுயவிவரம்',
    },
    recentActivity: 'சமீபத்திய செயல்பாடுகள்',
    noActivity: 'சமீபத்திய சந்தை ஒப்பீடுகள் அல்லது NetReturn கணக்கீடுகள் இல்லை.',
    demoBadge: 'மாதிரி தரவு',
    weatherCard: 'மாவட்ட நேரடி வானிலை',
    viewWeather: '7-நாள் வானிலை',
    netRecLabel: 'NetReturn AI பரிந்துரை',
    estNetReturn: 'மதிப்பிடப்பட்ட நிகர லாபம்',
    customizeExpenses: 'செலவுகளைத் திருத்துக',
  },
};

export function FarmerDashboard() {
  const { lang } = useLanguage();
  const { token } = useAuth();
  const txt = labels[lang];

  const [data, setData] = useState(null);
  const [weather, setWeather] = useState(null);
  const [weatherLocation, setWeatherLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCropId, setSelectedCropId] = useState('');
  const [alertCropId, setAlertCropId] = useState('');
  const [alertPrice, setAlertPrice] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const json = await apiClient.get('/farmer/dashboard', { token });
      setData(json);
      if (json.availableCrops?.length > 0) {
        setSelectedCropId((prev) => prev || String(json.availableCrops[0].id));
        setAlertCropId((prev) => prev || String(json.availableCrops[0].id));
      }
      const dist = findDistrictCoordinates(json.profile?.district);
      setWeatherLocation(lang === 'ta' ? dist.nameTa : dist.name);
      fetchDistrictWeather(dist.lat, dist.lon)
        .then((w) => setWeather(w))
        .catch(() => setWeather(null));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, lang]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleAddCrop = async () => {
    if (!selectedCropId) return;
    try {
      await apiClient.post('/farmer/saved-crops', { cropId: Number(selectedCropId) }, { token });
      fetchDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveCrop = async (cropId) => {
    try {
      await apiClient.delete(`/farmer/saved-crops/${cropId}`, { token });
      fetchDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    if (!alertCropId || !alertPrice) return;
    try {
      await apiClient.post(
        '/farmer/alerts',
        { cropId: Number(alertCropId), targetPrice: Number(alertPrice) },
        { token }
      );
      setAlertPrice('');
      fetchDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    try {
      await apiClient.delete(`/farmer/alerts/${alertId}`, { token });
      fetchDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <LoadingState message={txt.loading} />;
  }

  if (error && !data) {
    return (
      <ErrorBanner
        title={txt.errorTitle}
        message={error}
        onRetry={fetchDashboard}
        retryLabel={txt.retry}
      />
    );
  }

  const profile = data?.profile;
  const marketPrices = data?.marketPrices || [];
  const savedCrops = data?.savedCrops || [];
  const availableCrops = data?.availableCrops || [];
  const priceAlerts = data?.priceAlerts || [];
  const recentActivity = data?.recentActivity || [];

  const chartData = marketPrices.slice(0, 8).map((item) => ({
    name: `${lang === 'ta' ? item.name_ta : item.name_en} (${item.district})`,
    price: Number(item.modal_price),
  }));

  return (
    <div className="space-y-6">
      {error && (
        <ErrorBanner title={txt.errorTitle} message={error} onRetry={fetchDashboard} retryLabel={txt.retry} />
      )}

      {/* 1. Welcome & Live District Weather */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-agri-200 bg-gradient-to-r from-agri-50 to-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-agri-700">
                {txt.welcome}
              </p>
              <h1 className="mt-1 text-2xl font-bold text-stone-900">
                {profile?.full_name || 'Farmer'}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-stone-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-agri-600" />
                  {profile?.village || '—'}, {profile?.district || '—'}
                </span>
                <Badge variant="green">
                  {txt.languageLabel}: {profile?.preferred_language === 'ta' ? 'தமிழ்' : 'English'}
                </Badge>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={fetchDashboard}>
              <RefreshCw className="h-4 w-4" />
              <span>{txt.retry}</span>
            </Button>
          </div>
        </Card>

        <Card className="border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-agri-700">
              <CloudSun className="h-4 w-4" />
              {txt.weatherCard}
            </span>
            <Link to="/weather" className="text-xs font-semibold text-agri-700 hover:underline">
              {txt.viewWeather} →
            </Link>
          </div>
          {weather ? (
            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <p className="text-2xl font-bold text-stone-900">{weather.current.tempC}°C</p>
                <p className="text-xs text-stone-500">
                  {weatherLocation} • {describeWeatherCode(weather.current.weatherCode, lang)}
                </p>
              </div>
              <div className="text-right text-xs text-stone-600">
                <p>{weather.current.humidity}% RH</p>
                <p>{weather.current.windKmh} km/h</p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-stone-500">
              {lang === 'ta' ? 'வானிலை விவரங்களைப் பார்க்க சொடுக்கவும்.' : 'Open Weather view for forecast.'}
            </p>
          )}
        </Card>
      </div>

      {/* 2. Quick Actions */}
      <Card>
        <CardHeader title={txt.quickActions} />
        <CardBody className="flex flex-wrap gap-2.5">
          {[
            { key: 'compare', to: '/mandi', label: txt.actions.compare, icon: BarChart3 },
            { key: 'forecast', to: '/forecast', label: txt.actions.forecast, icon: TrendingUp },
            { key: 'netReturn', to: '/net-return', label: txt.actions.netReturn, icon: Calculator },
            { key: 'smartFarming', to: '/smart-farming', label: txt.actions.smartFarming, icon: Sprout },
            { key: 'weather', to: '/weather', label: txt.actions.weather, icon: CloudSun },
            { key: 'analytics', to: '/analytics', label: txt.actions.analytics, icon: PieChart },
            { key: 'assistant', to: '/assistant', label: txt.actions.assistant, icon: Bot },
            { key: 'buyers', to: '/marketplace', label: txt.actions.buyers, icon: Handshake },
            { key: 'profile', to: '/profile', label: txt.actions.profile, icon: UserCircle },
          ].map(({ key, to, label, icon: Icon }) => (
            <Link key={key} to={to}>
              <Button variant="secondary" size="sm">
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Button>
            </Link>
          ))}
        </CardBody>
      </Card>

      {/* NetReturn AI Market Recommendation Summary */}
      {data?.netReturnSummary?.recommended && (
        <Card className="border-agri-200 bg-agri-50/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Badge variant="green">
                {txt.netRecLabel} ({data.netReturnSummary.cropName} • 500 kg)
              </Badge>
              <h2 className="mt-1.5 text-lg font-bold text-agri-900">
                {data.netReturnSummary.recommended.marketName}
              </h2>
              <p className="text-xs text-agri-800 mt-0.5">{data.netReturnSummary.explanation}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-agri-700">{txt.estNetReturn}</p>
              <p className="text-2xl font-bold text-agri-900">
                ₹{Number(data.netReturnSummary.recommended.estimatedNetReturn).toLocaleString()}
              </p>
              <Link to="/net-return" className="text-xs font-semibold text-agri-700 hover:underline">
                {txt.customizeExpenses} →
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* 3. Market Overview & Price Trends */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={txt.marketOverview} />
          <CardBody className="space-y-3">
            {marketPrices.length === 0 ? (
              <EmptyState title={txt.noPrices} />
            ) : (
              marketPrices.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border-b border-stone-100 pb-3 last:border-0 last:pb-0"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-stone-900">
                        {lang === 'ta' ? item.name_ta : item.name_en}
                      </p>
                      {item.is_demo && <Badge variant="amber">{txt.demoBadge}</Badge>}
                    </div>
                    <p className="text-xs text-stone-500">
                      {item.market_name} • {item.source_name} (
                      {new Date(item.source_date).toLocaleDateString()})
                    </p>
                  </div>
                  <p className="text-sm font-bold text-agri-700">
                    ₹{Number(item.modal_price).toLocaleString()} / {item.unit}
                  </p>
                </div>
              ))
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={txt.priceTrends} />
          <CardBody className="h-72">
            {chartData.length === 0 ? (
              <EmptyState title={txt.noTrends} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#78716c" />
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

      {/* 4. My Crops & Price Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={txt.myCrops} />
          <CardBody className="space-y-4">
            <div className="flex gap-2">
              <select
                value={selectedCropId}
                onChange={(e) => setSelectedCropId(e.target.value)}
                className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                {availableCrops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ta' ? c.name_ta : c.name_en}
                  </option>
                ))}
              </select>
              <Button size="sm" onClick={handleAddCrop}>
                <Plus className="h-4 w-4" />
                <span>{txt.addCrop}</span>
              </Button>
            </div>

            {savedCrops.length === 0 ? (
              <EmptyState title={txt.noSavedCrops} icon={Sprout} />
            ) : (
              <div className="space-y-2">
                {savedCrops.map((crop) => (
                  <div
                    key={crop.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <Sprout className="h-4 w-4 text-agri-600" />
                      <span className="text-sm font-medium text-stone-900">
                        {lang === 'ta' ? crop.name_ta : crop.name_en}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCrop(crop.id)}
                      className="text-stone-400 hover:text-red-600"
                      aria-label="Remove crop"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={txt.priceAlerts} />
          <CardBody className="space-y-4">
            <form onSubmit={handleCreateAlert} className="flex flex-wrap gap-2">
              <select
                value={alertCropId}
                onChange={(e) => setAlertCropId(e.target.value)}
                className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                {availableCrops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ta' ? c.name_ta : c.name_en}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder={txt.targetPrice}
                value={alertPrice}
                onChange={(e) => setAlertPrice(e.target.value)}
                className="w-36 rounded-lg border border-stone-300 px-3 py-2 text-sm"
                required
              />
              <Button type="submit" size="sm">
                <Bell className="h-4 w-4" />
                <span>{txt.createAlert}</span>
              </Button>
            </form>

            {priceAlerts.length === 0 ? (
              <EmptyState title={txt.noAlerts} icon={Bell} />
            ) : (
              <div className="space-y-2">
                {priceAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200 px-3.5 py-2.5 text-sm"
                  >
                    <span>
                      <strong>{lang === 'ta' ? alert.name_ta : alert.name_en}</strong> •{' '}
                      {alert.condition} ₹{Number(alert.target_price).toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteAlert(alert.id)}
                      className="text-stone-400 hover:text-red-600"
                      aria-label="Delete alert"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* 5. Recent Activity */}
      <Card>
        <CardHeader title={txt.recentActivity} />
        <CardBody>
          {recentActivity.length === 0 ? (
            <EmptyState title={txt.noActivity} icon={Clock} />
          ) : (
            <div className="space-y-3">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 last:border-0 last:pb-0 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-agri-600" />
                    <span>
                      <strong>{lang === 'ta' ? act.name_ta : act.name_en}</strong> •{' '}
                      {act.market_name} ({act.quantity} {act.unit})
                    </span>
                  </div>
                  <span className="font-semibold text-agri-700">
                    ₹{Number(act.net_profit).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
