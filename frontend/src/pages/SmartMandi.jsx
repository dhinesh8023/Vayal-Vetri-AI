import { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart3, RefreshCw, Filter } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorBanner, EmptyState } from '../components/ui/StateViews';

const labels = {
  en: {
    title: 'Smart Mandi Intelligence',
    subtitle: 'Compare crop prices across agricultural markets and track historical trends.',
    filters: 'Filters',
    allCrops: 'All Crops',
    allStates: 'All States',
    allDistricts: 'All Districts',
    allMarkets: 'All Markets',
    startDate: 'From Date',
    endDate: 'To Date',
    reset: 'Reset',
    loading: 'Loading market intelligence...',
    error: 'Failed to load market data.',
    retry: 'Retry',
    historyTitle: 'Historical Price Trends (₹)',
    noHistory: 'No historical price records match the selected filters.',
    tableTitle: 'Market Comparison Table',
    noPrices: 'No market prices match the selected filters.',
    cols: {
      market: 'Market',
      crop: 'Crop',
      min: 'Min Price',
      max: 'Max Price',
      modal: 'Modal Price',
      arrival: 'Arrival Qty',
      source: 'Data Source',
      date: 'Source Date',
    },
    demoBadge: 'Demo / Historical',
    verifiedBadge: 'Verified',
  },
  ta: {
    title: 'ஸ்மார்ட் மண்டி நுண்ணறிவு',
    subtitle: 'வேளாண் சந்தைகளில் பயிர் விலைகளை ஒப்பிட்டு வரலாற்று போக்குகளைக் கண்காணிக்கவும்.',
    filters: 'வடிகட்டிகள்',
    allCrops: 'அனைத்து பயிர்கள்',
    allStates: 'அனைத்து மாநிலங்கள்',
    allDistricts: 'அனைத்து மாவட்டங்கள்',
    allMarkets: 'அனைத்து சந்தைகள்',
    startDate: 'தொடக்க தேதி',
    endDate: 'இறுதி தேதி',
    reset: 'மீட்டமை',
    loading: 'சந்தை தகவல்கள் ஏற்றப்படுகின்றன...',
    error: 'சந்தை தரவை ஏற்ற முடியவில்லை.',
    retry: 'மீண்டும் முயற்சிக்கவும்',
    historyTitle: 'வரலாற்று விலை போக்கு (₹)',
    noHistory: 'தேர்ந்தெடுக்கப்பட்ட வடிகட்டிகளுக்கு வரலாற்று விலை தரவு இல்லை.',
    tableTitle: 'சந்தை ஒப்பீட்டு அட்டவணை',
    noPrices: 'தேர்ந்தெடுக்கப்பட்ட வடிகட்டிகளுக்கு சந்தை விலைகள் இல்லை.',
    cols: {
      market: 'சந்தை',
      crop: 'பயிர்',
      min: 'குறைந்தபட்ச விலை',
      max: 'அதிகபட்ச விலை',
      modal: 'சராசரி விலை',
      arrival: 'வரத்து அளவு',
      source: 'தரவு மூலம்',
      date: 'தேதி',
    },
    demoBadge: 'மாதிரி / வரலாற்று தரவு',
    verifiedBadge: 'சரிபார்க்கப்பட்டது',
  },
};

export function SmartMandi() {
  const { lang } = useLanguage();
  const txt = labels[lang];

  const [crops, setCrops] = useState([]);
  const [markets, setMarkets] = useState([]);
  const [prices, setPrices] = useState([]);
  const [history, setHistory] = useState([]);

  const [cropId, setCropId] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [district, setDistrict] = useState('');
  const [marketId, setMarketId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiClient.get('/mandi/crops'), apiClient.get('/mandi/markets')])
      .then(([cData, mData]) => {
        setCrops(cData.crops || []);
        setMarkets(mData.markets || []);
      })
      .catch(() => {
        // Handled by main fetch
      });
  }, []);

  const states = useMemo(
    () => [...new Set(markets.map((m) => m.state))],
    [markets]
  );

  const districts = useMemo(
    () =>
      [...new Set(markets.filter((m) => !stateFilter || m.state === stateFilter).map((m) => m.district))],
    [markets, stateFilter]
  );

  const filteredMarkets = useMemo(
    () =>
      markets.filter(
        (m) =>
          (!stateFilter || m.state === stateFilter) &&
          (!district || m.district === district)
      ),
    [markets, stateFilter, district]
  );

  const fetchMandiData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (cropId) params.set('cropId', cropId);
      if (stateFilter) params.set('state', stateFilter);
      if (district) params.set('district', district);
      if (marketId) params.set('marketId', marketId);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      params.set('page', String(page));
      params.set('limit', '15');

      const [pJson, hJson] = await Promise.all([
        apiClient.get(`/mandi/prices?${params.toString()}`),
        apiClient.get(`/mandi/history?${params.toString()}`),
      ]);
      setPrices(pJson.prices || []);
      if (pJson.pagination) setPagination(pJson.pagination);
      setHistory(hJson.history || []);
    } catch (err) {
      setError(err.message || txt.error);
    } finally {
      setLoading(false);
    }
  }, [cropId, stateFilter, district, marketId, startDate, endDate, page, txt.error]);

  useEffect(() => {
    fetchMandiData();
  }, [fetchMandiData]);

  const handleReset = () => {
    setCropId('');
    setStateFilter('');
    setDistrict('');
    setMarketId('');
    setStartDate('');
    setEndDate('');
  };

  const chartData = history.map((item) => ({
    date: new Date(item.source_date).toLocaleDateString(),
    min: Number(item.min_price),
    modal: Number(item.modal_price),
    max: Number(item.max_price),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <BarChart3 className="h-6 w-6 text-agri-600" />
            <span>{txt.title}</span>
          </h1>
          <p className="text-sm text-stone-500">{txt.subtitle}</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchMandiData}>
          <RefreshCw className="h-4 w-4" />
          <span>{txt.retry}</span>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader
          title={txt.filters}
          action={
            <Button variant="ghost" size="sm" onClick={handleReset}>
              {txt.reset}
            </Button>
          }
        />
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            value={cropId}
            onChange={(e) => setCropId(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{txt.allCrops}</option>
            {crops.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === 'ta' ? c.name_ta : c.name_en}
              </option>
            ))}
          </select>

          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setDistrict('');
              setMarketId('');
            }}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{txt.allStates}</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setMarketId('');
            }}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{txt.allDistricts}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={marketId}
            onChange={(e) => setMarketId(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{txt.allMarkets}</option>
            {filteredMarkets.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label={txt.startDate}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label={txt.endDate}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </CardBody>
      </Card>

      {loading ? (
        <LoadingState message={txt.loading} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={fetchMandiData} retryLabel={txt.retry} />
      ) : (
        <>
          {/* Price History Chart */}
          <Card>
            <CardHeader title={txt.historyTitle} />
            <CardBody className="h-72">
              {chartData.length === 0 ? (
                <EmptyState title={txt.noHistory} compact />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#78716c" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#78716c" />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="min" name={txt.cols.min} stroke="#d97706" strokeWidth={2} />
                    <Line type="monotone" dataKey="modal" name={txt.cols.modal} stroke="#277842" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="max" name={txt.cols.max} stroke="#1c4d2d" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardBody>
          </Card>

          {/* Market Comparison Table + Mobile Cards */}
          <Card>
            <CardHeader
              title={txt.tableTitle}
              action={<Filter className="h-4 w-4 text-stone-400" />}
            />
            <CardBody className="p-0">
              {prices.length === 0 ? (
                <div className="p-5">
                  <EmptyState title={txt.noPrices} />
                </div>
              ) : (
                <>
                  {/* Mobile Card List (< sm) */}
                  <div className="divide-y divide-stone-100 sm:hidden">
                    {prices.map((row) => (
                      <div key={row.id} className="p-4 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-stone-900">
                              {lang === 'ta' ? row.name_ta : row.name_en}
                            </p>
                            <p className="text-xs text-stone-500">
                              {row.market_name} ({row.district})
                            </p>
                          </div>
                          <p className="text-sm font-bold text-agri-700">
                            ₹{Number(row.modal_price).toLocaleString()} / {row.unit}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                          <span>
                            {txt.cols.min}: ₹{Number(row.min_price).toLocaleString()} • {txt.cols.max}: ₹
                            {Number(row.max_price).toLocaleString()}
                          </span>
                          <Badge variant={row.is_demo ? 'amber' : 'green'}>
                            {row.is_demo ? txt.demoBadge : txt.verifiedBadge}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-stone-400">
                          {row.source_name} • {new Date(row.source_date).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table (>= sm) */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                        <tr>
                          <th className="px-4 py-3">{txt.cols.market}</th>
                          <th className="px-4 py-3">{txt.cols.crop}</th>
                          <th className="px-4 py-3">{txt.cols.min}</th>
                          <th className="px-4 py-3">{txt.cols.modal}</th>
                          <th className="px-4 py-3">{txt.cols.max}</th>
                          <th className="px-4 py-3">{txt.cols.arrival}</th>
                          <th className="px-4 py-3">{txt.cols.source}</th>
                          <th className="px-4 py-3">{txt.cols.date}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {prices.map((row) => (
                          <tr key={row.id} className="hover:bg-stone-50/70">
                            <td className="px-4 py-3 font-medium text-stone-900">
                              {row.market_name}
                              <span className="block text-xs font-normal text-stone-500">
                                {row.district}, {row.state}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-stone-800">
                              {lang === 'ta' ? row.name_ta : row.name_en}
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              ₹{Number(row.min_price).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 font-semibold text-agri-700">
                              ₹{Number(row.modal_price).toLocaleString()} / {row.unit}
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              ₹{Number(row.max_price).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              {row.arrival_quantity
                                ? `${Number(row.arrival_quantity).toLocaleString()} ${row.unit}`
                                : '—'}
                            </td>
                            <td className="px-4 py-3">
                              <span className="block text-xs text-stone-700">{row.source_name}</span>
                              <Badge
                                variant={row.is_demo ? 'amber' : 'green'}
                                className="mt-1"
                              >
                                {row.is_demo ? txt.demoBadge : txt.verifiedBadge}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-xs text-stone-600">
                              {new Date(row.source_date).toLocaleDateString()}
                              <span className="block text-[11px] text-stone-400">
                                {row.data_type || (row.is_demo ? 'demo' : 'verified')}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardBody>
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-stone-100 px-4 py-3 text-xs text-stone-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
