import { useState, useEffect, useCallback } from 'react';
import { CloudSun, Droplets, Wind, Thermometer, Compass, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import {
  TAMIL_NADU_DISTRICTS,
  fetchDistrictWeather,
  describeWeatherCode,
} from '../services/weatherService';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorBanner } from '../components/ui/StateViews';

const labels = {
  en: {
    title: 'Agricultural Weather Intelligence',
    subtitle: 'Live district temperature, rainfall, humidity, and field operation guidance.',
    district: 'District',
    useGps: 'Use My GPS',
    refresh: 'Refresh',
    loading: 'Fetching live meteorological data...',
    source: 'Source: Open-Meteo Live Meteorological API',
    temp: 'Current Temperature',
    humidity: 'Humidity',
    wind: 'Wind Speed',
    rainNow: 'Current Rain',
    advisories: 'Field Timing Advisories',
    chartTitle: '7-Day Temperature (°C) & Rainfall (mm)',
    forecastTitle: '7-Day District Forecast',
    sprayGood: 'Wind speed is moderate — favorable window for foliar spraying.',
    sprayCaution: 'Wind > 15 km/h — avoid herbicide/pesticide spraying to reduce drift.',
    rainAlert: 'Rain probability is high today — postpone open sun-drying or fertilizer broadcast.',
    rainLow: 'Low near-term rain risk — suitable for harvesting and transport.',
  },
  ta: {
    title: 'வேளாண் வானிலை நுண்ணறிவு',
    subtitle: 'மாவட்ட நேரடி வெப்பநிலை, மழை, ஈரப்பதம் மற்றும் வயல் பணி வழிகாட்டல்.',
    district: 'மாவட்டம்',
    useGps: 'என் இருப்பிடம் (GPS)',
    refresh: 'புதுப்பி',
    loading: 'நேரடி வானிலை தகவல் ஏற்றப்படுகிறது...',
    source: 'மூலம்: Open-Meteo நேரடி வானிலை API',
    temp: 'தற்போதைய வெப்பநிலை',
    humidity: 'காற்றின் ஈரப்பதம்',
    wind: 'காற்றின் வேகம்',
    rainNow: 'தற்போதைய மழை',
    advisories: 'வயல் பணி ஆலோசனைகள்',
    chartTitle: '7-நாள் வெப்பநிலை (°C) & மழையளவு (mm)',
    forecastTitle: '7-நாள் மாவட்ட வானிலை கணிப்பு',
    sprayGood: 'காற்றின் வேகம் மிதமாக உள்ளது — மருந்து தெளிக்க உகந்த நேரம்.',
    sprayCaution: 'காற்று > 15 km/h — தெளிப்புப் பணிகளைத் தவிர்க்கவும்.',
    rainAlert: 'இன்று மழை வாய்ப்பு அதிகம் — உலர்த்துதல் மற்றும் உரமிடுதலைத் தள்ளிப் போடவும்.',
    rainLow: 'மழை அபாயம் குறைவு — அறுவடை மற்றும் சந்தை போக்குவரத்திற்கு உகந்தது.',
  },
};

export function Weather() {
  const { lang } = useLanguage();
  const txt = labels[lang];

  const [selected, setSelected] = useState(TAMIL_NADU_DISTRICTS[0]);
  const [customLabel, setCustomLabel] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWeather = useCallback(async (lat, lon) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchDistrictWeather(lat, lon);
      setWeather(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(selected.lat, selected.lon);
  }, [selected, loadWeather]);

  const handleGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomLabel(lang === 'ta' ? 'தற்போதைய GPS இருப்பிடம்' : 'Current GPS Location');
        loadWeather(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setError('Unable to access browser GPS location. Please choose a district.');
      }
    );
  };

  const today = weather?.daily?.[0];
  const highWind = Number(weather?.current?.windKmh || 0) > 15;
  const highRain = Number(today?.rainProb || 0) >= 50 || Number(today?.rainMm || 0) >= 5;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <CloudSun className="h-6 w-6 text-agri-600" />
            <span>{txt.title}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">{txt.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selected.name}
            onChange={(e) => {
              const found = TAMIL_NADU_DISTRICTS.find((d) => d.name === e.target.value);
              if (found) {
                setCustomLabel('');
                setSelected(found);
              }
            }}
            aria-label={txt.district}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium"
          >
            {TAMIL_NADU_DISTRICTS.map((d) => (
              <option key={d.name} value={d.name}>
                {lang === 'ta' ? d.nameTa : d.name}
              </option>
            ))}
          </select>
          <Button type="button" variant="outline" size="sm" onClick={handleGps}>
            <Compass className="h-4 w-4 text-agri-600" />
            <span>{txt.useGps}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => loadWeather(selected.lat, selected.lon)}
          >
            <RefreshCw className="h-4 w-4" />
            <span>{txt.refresh}</span>
          </Button>
        </div>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => loadWeather(selected.lat, selected.lon)}
          retryLabel={txt.refresh}
        />
      )}

      {loading ? (
        <LoadingState message={txt.loading} />
      ) : (
        weather && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
              <Badge variant="green">
                {customLabel || (lang === 'ta' ? selected.nameTa : selected.name)} —{' '}
                {describeWeatherCode(weather.current.weatherCode, lang)}
              </Badge>
              <span>{txt.source}</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-500">{txt.temp}</span>
                  <Thermometer className="h-4 w-4 text-agri-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-stone-900">
                  {weather.current.tempC ?? '—'}°C
                </p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-500">{txt.humidity}</span>
                  <Droplets className="h-4 w-4 text-agri-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-stone-900">
                  {weather.current.humidity ?? '—'}%
                </p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-500">{txt.wind}</span>
                  <Wind className="h-4 w-4 text-agri-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-stone-900">
                  {weather.current.windKmh ?? '—'} km/h
                </p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-stone-500">{txt.rainNow}</span>
                  <CloudSun className="h-4 w-4 text-agri-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-stone-900">
                  {weather.current.precipitationMm} mm
                </p>
              </Card>
            </div>

            <Card className="border-agri-200 bg-agri-50/60 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-agri-800">
                {txt.advisories}
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-stone-800 list-disc pl-5">
                <li>{highWind ? txt.sprayCaution : txt.sprayGood}</li>
                <li>{highRain ? txt.rainAlert : txt.rainLow}</li>
              </ul>
            </Card>

            <Card>
              <CardHeader title={txt.chartTitle} />
              <CardBody className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={weather.daily}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#78716c" />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} stroke="#78716c" />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11 }}
                      stroke="#78716c"
                    />
                    <Tooltip />
                    <Legend />
                    <Bar
                      yAxisId="right"
                      dataKey="rainMm"
                      name="Rain (mm)"
                      fill="#94d0a6"
                      radius={[4, 4, 0, 0]}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="tempMax"
                      name="Max °C"
                      stroke="#277842"
                      strokeWidth={2}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="tempMin"
                      name="Min °C"
                      stroke="#d97706"
                      strokeWidth={2}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title={txt.forecastTitle} />
              <CardBody>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                  {weather.daily.map((day) => (
                    <div
                      key={day.date}
                      className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-center"
                    >
                      <p className="text-xs font-semibold text-stone-700">{day.date.slice(5)}</p>
                      <p className="mt-1 text-xs text-stone-500">
                        {describeWeatherCode(day.weatherCode, lang)}
                      </p>
                      <p className="mt-2 text-sm font-bold text-stone-900">
                        {day.tempMax}° / {day.tempMin}°
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-agri-700">
                        {day.rainMm} mm ({day.rainProb}%)
                      </p>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </>
        )
      )}
    </div>
  );
}
