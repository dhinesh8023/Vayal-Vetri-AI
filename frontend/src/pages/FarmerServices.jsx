import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Tractor,
  Wallet,
  TrendingUp,
  Bell,
  Landmark,
  Wifi,
  WifiOff,
  RefreshCw,
  Plus,
  Trash2,
  ExternalLink,
  MessageSquarePlus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { Card, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  loadOfflineCache,
  saveOfflineCache,
  loadSyncQueue,
  queueOfflineMutation,
  getPendingCount,
  clearSyncQueue,
  makeClientId,
} from '../utils/offlineStore';

const CATEGORIES = [
  'seeds',
  'fertilizer',
  'pesticide',
  'labor',
  'irrigation',
  'transport',
  'machinery',
  'packaging',
  'other',
];

export function FarmerServices() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isTa = lang === 'ta';

  const [tab, setTab] = useState('finance');
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(() => getPendingCount());
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const [farms, setFarms] = useState(() => loadOfflineCache().farms || []);
  const [expenses, setExpenses] = useState(() => loadOfflineCache().expenses || []);
  const [harvests, setHarvests] = useState(() => loadOfflineCache().harvests || []);
  const [incomes, setIncomes] = useState(() => loadOfflineCache().incomes || []);
  const [schemes, setSchemes] = useState(() => loadOfflineCache().schemes || []);
  const [consultations, setConsultations] = useState([]);
  const [prefs, setPrefs] = useState({
    weather_alerts: true,
    price_alerts: true,
    order_updates: true,
    expert_replies: true,
    push_enabled: false,
    preferred_language: lang,
    pushProvider: 'in_app_and_web_push_ready',
  });

  // Forms
  const [farmForm, setFarmForm] = useState({
    farmName: '',
    areaAcres: '',
    village: '',
    district: 'Dharmapuri',
    soilType: '',
    irrigationType: '',
  });
  const [expenseForm, setExpenseForm] = useState({
    category: 'fertilizer',
    cropName: 'Tomato',
    amount: '',
    expenseDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [harvestForm, setHarvestForm] = useState({
    cropName: 'Tomato',
    quantityKg: '',
    unitPricePerKg: '',
    marketName: '',
    harvestDate: new Date().toISOString().slice(0, 10),
  });
  const [consultForm, setConsultForm] = useState({
    cropName: 'Tomato',
    topic: '',
    question: '',
    urgency: 'normal',
  });

  const syncPendingQueue = useCallback(async () => {
    if (!user || user.role !== 'farmer' || !navigator.onLine) return;
    const queue = loadSyncQueue();
    if (getPendingCount(queue) === 0) return;
    setSyncing(true);
    setError('');
    try {
      const res = await apiClient.post('/v1/farmer-services/sync', queue);
      const data = res?.data;
      if (data?.snapshot) {
        setExpenses(data.snapshot.expenses || []);
        setHarvests(data.snapshot.harvests || []);
        setIncomes(data.snapshot.incomes || []);
        saveOfflineCache({
          expenses: data.snapshot.expenses || [],
          harvests: data.snapshot.harvests || [],
          incomes: data.snapshot.incomes || [],
        });
      }
      clearSyncQueue();
      setPendingCount(0);
      const conflictNote = data?.conflicts?.length
        ? ` (${data.conflicts.length} conflict(s) kept server version)`
        : '';
      setStatusMsg(
        (isTa ? 'ஆஃப்லைன் பதிவுகள் ஒத்திசைக்கப்பட்டன' : 'Offline records synced') + conflictNote
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  }, [user, isTa]);

  const loadAllData = useCallback(async () => {
    try {
      const schemeRes = await apiClient.get('/v1/farmer-services/schemes', { skipAuth: true });
      const fetchedSchemes = schemeRes?.data?.schemes || [];
      setSchemes(fetchedSchemes);
      saveOfflineCache({ schemes: fetchedSchemes });
    } catch {
      // Keep offline cached schemes
    }

    if (!user || !navigator.onLine) return;

    try {
      if (user.role === 'farmer' || user.role === 'admin') {
        const [farmRes, expRes, harvRes, incRes, prefRes, consRes] = await Promise.allSettled([
          apiClient.get('/v1/farms'),
          apiClient.get('/v1/farmer-services/expenses'),
          apiClient.get('/v1/farmer-services/harvests'),
          apiClient.get('/v1/farmer-services/incomes'),
          apiClient.get('/v1/farmer-services/notification-preferences'),
          apiClient.get('/v1/farmer-services/consultations'),
        ]);
        const nextCache = {};
        if (farmRes.status === 'fulfilled') {
          const list = farmRes.value?.data?.farms || farmRes.value?.data || [];
          setFarms(Array.isArray(list) ? list : []);
          nextCache.farms = Array.isArray(list) ? list : [];
        }
        if (expRes.status === 'fulfilled') {
          setExpenses(expRes.value?.data?.expenses || []);
          nextCache.expenses = expRes.value?.data?.expenses || [];
        }
        if (harvRes.status === 'fulfilled') {
          setHarvests(harvRes.value?.data?.harvests || []);
          nextCache.harvests = harvRes.value?.data?.harvests || [];
        }
        if (incRes.status === 'fulfilled') {
          setIncomes(incRes.value?.data?.incomes || []);
          nextCache.incomes = incRes.value?.data?.incomes || [];
        }
        if (prefRes.status === 'fulfilled' && prefRes.value?.data?.preferences) {
          setPrefs(prefRes.value.data.preferences);
        }
        if (consRes.status === 'fulfilled') {
          setConsultations(consRes.value?.data?.consultations || []);
        }
        saveOfflineCache(nextCache);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [user]);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      syncPendingQueue();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    loadAllData();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [loadAllData, syncPendingQueue]);

  // Derived Profit & Loss (works offline too!)
  const pnl = useMemo(() => {
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalIncome = incomes.reduce((s, i) => s + Number(i.amount || 0), 0);
    const netProfit = totalIncome - totalExpenses;
    const catMap = {};
    for (const e of expenses) {
      const k = e.category || 'other';
      catMap[k] = (catMap[k] || 0) + Number(e.amount || 0);
    }
    const categoryData = Object.entries(catMap).map(([name, amount]) => ({
      name,
      amount: Number(amount.toFixed(2)),
    }));
    return {
      totalExpenses: Number(totalExpenses.toFixed(2)),
      totalIncome: Number(totalIncome.toFixed(2)),
      netProfit: Number(netProfit.toFixed(2)),
      margin: totalIncome > 0 ? Number(((netProfit / totalIncome) * 100).toFixed(1)) : 0,
      categoryData,
    };
  }, [expenses, incomes]);

  async function handleAddFarm(e) {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      await apiClient.post('/v1/farms', {
        ...farmForm,
        areaAcres: Number(farmForm.areaAcres),
      });
      setFarmForm({ farmName: '', areaAcres: '', village: '', district: 'Dharmapuri', soilType: '', irrigationType: '' });
      setStatusMsg(isTa ? 'நிலம் சேர்க்கப்பட்டது.' : 'Farm added.');
      loadAllData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    const payload = {
      clientId: makeClientId('exp'),
      clientUpdatedAt: new Date().toISOString(),
      category: expenseForm.category,
      cropName: expenseForm.cropName,
      amount: Number(expenseForm.amount),
      expenseDate: expenseForm.expenseDate,
      notes: expenseForm.notes,
    };

    if (!navigator.onLine || !user) {
      const { queue, record } = queueOfflineMutation('expenses', payload);
      const nextExpenses = [{ ...record, id: record.clientId, crop_name: record.cropName, expense_date: record.expenseDate, offlinePending: true }, ...expenses];
      setExpenses(nextExpenses);
      saveOfflineCache({ expenses: nextExpenses });
      setPendingCount(getPendingCount(queue));
      setStatusMsg(isTa ? 'ஆஃப்லைனில் சேமிக்கப்பட்டது. இணையம் வந்தவுடன் ஒத்திசைக்கப்படும்.' : 'Saved offline. Will auto-sync when online.');
      setExpenseForm({ ...expenseForm, amount: '', notes: '' });
      return;
    }

    try {
      const res = await apiClient.post('/v1/farmer-services/expenses', payload);
      const nextExpenses = [res.data.expense, ...expenses];
      setExpenses(nextExpenses);
      saveOfflineCache({ expenses: nextExpenses });
      setExpenseForm({ ...expenseForm, amount: '', notes: '' });
      setStatusMsg(isTa ? 'செலவு பதிவு செய்யப்பட்டது.' : 'Expense recorded.');
    } catch (err) {
      const { queue, record } = queueOfflineMutation('expenses', payload);
      setPendingCount(getPendingCount(queue));
      const nextExpenses = [{ ...record, id: record.clientId, crop_name: record.cropName, expense_date: record.expenseDate, offlinePending: true }, ...expenses];
      setExpenses(nextExpenses);
      saveOfflineCache({ expenses: nextExpenses });
      setError(`${err.message} — queued offline for sync.`);
    }
  }

  async function handleAddHarvest(e) {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    const payload = {
      clientId: makeClientId('har'),
      clientUpdatedAt: new Date().toISOString(),
      cropName: harvestForm.cropName,
      quantityKg: Number(harvestForm.quantityKg),
      unitPricePerKg: harvestForm.unitPricePerKg ? Number(harvestForm.unitPricePerKg) : undefined,
      marketName: harvestForm.marketName,
      harvestDate: harvestForm.harvestDate,
    };

    if (!navigator.onLine || !user) {
      const { queue, record } = queueOfflineMutation('harvests', payload);
      setPendingCount(getPendingCount(queue));
      const nextHarvests = [{ ...record, id: record.clientId, crop_name: record.cropName, quantity_kg: record.quantityKg, harvest_date: record.harvestDate, offlinePending: true }, ...harvests];
      setHarvests(nextHarvests);
      saveOfflineCache({ harvests: nextHarvests });
      setStatusMsg(isTa ? 'அறுவடை ஆஃப்லைனில் சேமிக்கப்பட்டது.' : 'Harvest saved offline.');
      setHarvestForm({ ...harvestForm, quantityKg: '', unitPricePerKg: '', marketName: '' });
      return;
    }

    try {
      await apiClient.post('/v1/farmer-services/harvests', payload);
      setHarvestForm({ ...harvestForm, quantityKg: '', unitPricePerKg: '', marketName: '' });
      setStatusMsg(isTa ? 'அறுவடை மற்றும் வருமானம் பதிவு செய்யப்பட்டது.' : 'Harvest & linked income recorded.');
      loadAllData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteExpense(id) {
    if (typeof id === 'string') return;
    try {
      await apiClient.delete(`/v1/farmer-services/expenses/${id}`);
      const next = expenses.filter((e) => e.id !== id);
      setExpenses(next);
      saveOfflineCache({ expenses: next });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSavePrefs(nextPrefs) {
    setPrefs(nextPrefs);
    if (!user) return;
    try {
      const res = await apiClient.put('/v1/farmer-services/notification-preferences', {
        weatherAlerts: nextPrefs.weather_alerts,
        priceAlerts: nextPrefs.price_alerts,
        orderUpdates: nextPrefs.order_updates,
        expertReplies: nextPrefs.expert_replies,
        pushEnabled: nextPrefs.push_enabled,
        preferredLanguage: nextPrefs.preferred_language,
      });
      setPrefs(res.data.preferences);
      setStatusMsg(isTa ? 'அறிவிப்பு விருப்பங்கள் சேமிக்கப்பட்டன.' : 'Notification preferences saved.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmitConsultation(e) {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      await apiClient.post('/v1/farmer-services/consultations', consultForm);
      setConsultForm({ cropName: 'Tomato', topic: '', question: '', urgency: 'normal' });
      setStatusMsg(isTa ? 'வல்லுநர் ஆலோசனை கேள்வி அனுப்பப்பட்டது.' : 'Expert consultation request submitted.');
      loadAllData();
    } catch (err) {
      setError(err.message);
    }
  }

  const tabs = [
    { id: 'farms', label: isTa ? 'என் நிலங்கள்' : 'My Farms', icon: Tractor },
    { id: 'finance', label: isTa ? 'செலவு & அறுவடை' : 'Expenses & Harvest', icon: Wallet },
    { id: 'pnl', label: isTa ? 'லாப / நஷ்டம்' : 'Profit & Loss', icon: TrendingUp },
    { id: 'alerts', label: isTa ? 'அறிவிப்புகள்' : 'Alerts & Push', icon: Bell },
    { id: 'schemes', label: isTa ? 'திட்டங்கள் & வல்லுநர்' : 'Schemes & Expert', icon: Landmark },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Offline Sync Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            {isTa ? 'மேம்பட்ட விவசாயி சேவைகள்' : 'Advanced Farmer Services'}
          </h1>
          <p className="text-sm text-stone-500">
            {isTa
              ? 'நிலப் பதிவு, செலவு, அறுவடை, லாப-நஷ்ட அறிக்கை, அரசு திட்டங்கள் & ஆஃப்லைன் ஒத்திசைவு'
              : 'Multi-farm registry, expenses, harvests, P&L reports, govt schemes & offline sync'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              online ? 'bg-agri-50 text-agri-800 border border-agri-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {online ? (isTa ? 'ஆன்லைன்' : 'Online') : isTa ? 'ஆஃப்லைன் பயன்முறை' : 'Offline Mode'}
          </span>

          {pendingCount > 0 && (
            <Button size="sm" variant="outline" onClick={syncPendingQueue} disabled={syncing || !online}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {isTa ? `ஒத்திசை (${pendingCount})` : `Sync (${pendingCount})`}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-lg border border-agri-200 bg-agri-50 px-4 py-3 text-sm text-agri-800">
          {statusMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              tab === id
                ? 'bg-agri-700 text-white shadow-sm'
                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: My Farms */}
      {tab === 'farms' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardBody className="space-y-4">
              <h2 className="text-lg font-semibold text-stone-900">
                {isTa ? 'புதிய நிலம் சேர்' : 'Add Farm Plot'}
              </h2>
              <form onSubmit={handleAddFarm} className="space-y-3">
                <input
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  placeholder={isTa ? 'நிலத்தின் பெயர் (எ.கா. தெற்கு தோட்டம்)' : 'Farm Name (e.g. South Plot)'}
                  value={farmForm.farmName}
                  onChange={(e) => setFarmForm({ ...farmForm, farmName: e.target.value })}
                  required
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    type="number"
                    step="0.1"
                    min="0.1"
                    placeholder={isTa ? 'ஏக்கர்' : 'Area (acres)'}
                    value={farmForm.areaAcres}
                    onChange={(e) => setFarmForm({ ...farmForm, areaAcres: e.target.value })}
                    required
                  />
                  <input
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    placeholder={isTa ? 'கிராமம்' : 'Village'}
                    value={farmForm.village}
                    onChange={(e) => setFarmForm({ ...farmForm, village: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    placeholder={isTa ? 'மாவட்டம்' : 'District'}
                    value={farmForm.district}
                    onChange={(e) => setFarmForm({ ...farmForm, district: e.target.value })}
                    required
                  />
                  <input
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    placeholder={isTa ? 'மண் வகை (விருப்பம்)' : 'Soil Type (optional)'}
                    value={farmForm.soilType}
                    onChange={(e) => setFarmForm({ ...farmForm, soilType: e.target.value })}
                  />
                </div>
                <Button type="submit" disabled={!user}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  {isTa ? 'நிலம் சேர்' : 'Save Farm'}
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <h2 className="text-lg font-semibold text-stone-900">
                {isTa ? `பதிவு செய்யப்பட்ட நிலங்கள் (${farms.length})` : `Registered Farms (${farms.length})`}
              </h2>
              {farms.length === 0 ? (
                <p className="text-sm text-stone-500">
                  {user
                    ? isTa ? 'இன்னும் நிலங்கள் சேர்க்கப்படவில்லை.' : 'No farms registered yet.'
                    : isTa ? 'நிலங்களை நிர்வகிக்க விவசாயியாக உள்நுழையவும்.' : 'Log in as a farmer to manage your farms.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {farms.map((f) => (
                    <div key={f.id} className="rounded-lg border border-stone-200 p-3 text-sm">
                      <p className="font-semibold text-stone-900">{f.farm_name}</p>
                      <p className="text-stone-600">
                        {f.area_acres} acres · {f.village}, {f.district}
                      </p>
                      {f.soil_type && (
                        <p className="text-xs text-stone-500">Soil: {f.soil_type}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* Tab 2: Expenses & Harvest */}
      {tab === 'finance' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardBody className="space-y-4">
                <h2 className="text-lg font-semibold text-stone-900">
                  {isTa ? 'விவசாய செலவு பதிவு' : 'Track Farming Expense'}
                </h2>
                <form onSubmit={handleAddExpense} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <select
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                      value={expenseForm.category}
                      onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      placeholder={isTa ? 'பயிர்' : 'Crop'}
                      value={expenseForm.cropName}
                      onChange={(e) => setExpenseForm({ ...expenseForm, cropName: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={isTa ? 'தொகை (₹)' : 'Amount (₹)'}
                      value={expenseForm.amount}
                      onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                      required
                    />
                    <input
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      type="date"
                      value={expenseForm.expenseDate}
                      onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                    />
                  </div>
                  <input
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    placeholder={isTa ? 'குறிப்பு (விருப்பம்)' : 'Notes (optional)'}
                    value={expenseForm.notes}
                    onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                  />
                  <Button type="submit">
                    <Plus className="mr-1.5 h-4 w-4" />
                    {online ? (isTa ? 'செலவு சேமி' : 'Add Expense') : isTa ? 'ஆஃப்லைனில் சேமி' : 'Queue Offline'}
                  </Button>
                </form>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="space-y-4">
                <h2 className="text-lg font-semibold text-stone-900">
                  {isTa ? 'அறுவடை & வருமானம் பதிவு' : 'Record Harvest & Income'}
                </h2>
                <form onSubmit={handleAddHarvest} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      placeholder={isTa ? 'பயிர்' : 'Crop'}
                      value={harvestForm.cropName}
                      onChange={(e) => setHarvestForm({ ...harvestForm, cropName: e.target.value })}
                      required
                    />
                    <input
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      type="number"
                      min="1"
                      placeholder={isTa ? 'அளவு (கிலோ)' : 'Quantity (kg)'}
                      value={harvestForm.quantityKg}
                      onChange={(e) => setHarvestForm({ ...harvestForm, quantityKg: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={isTa ? 'விலை/கிலோ (₹)' : 'Price per kg (₹)'}
                      value={harvestForm.unitPricePerKg}
                      onChange={(e) => setHarvestForm({ ...harvestForm, unitPricePerKg: e.target.value })}
                    />
                    <input
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      placeholder={isTa ? 'சந்தை பெயர்' : 'Market / Buyer'}
                      value={harvestForm.marketName}
                      onChange={(e) => setHarvestForm({ ...harvestForm, marketName: e.target.value })}
                    />
                  </div>
                  <Button type="submit">
                    <Plus className="mr-1.5 h-4 w-4" />
                    {isTa ? 'அறுவடை சேமி' : 'Save Harvest'}
                  </Button>
                </form>
              </CardBody>
            </Card>
          </div>

          {/* Expense list */}
          <Card>
            <CardBody className="space-y-3">
              <h3 className="font-semibold text-stone-900">
                {isTa ? `சமீபத்திய செலவுகள் (${expenses.length})` : `Recent Expenses (${expenses.length})`}
              </h3>
              {expenses.length === 0 ? (
                <p className="text-sm text-stone-500">
                  {isTa ? 'செலவு பதிவுகள் இன்னும் இல்லை.' : 'No expense records yet.'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
                      <tr>
                        <th className="py-2 pr-3">{isTa ? 'தேதி' : 'Date'}</th>
                        <th className="py-2 pr-3">{isTa ? 'வகை' : 'Category'}</th>
                        <th className="py-2 pr-3">{isTa ? 'பயிர்' : 'Crop'}</th>
                        <th className="py-2 pr-3 text-right">{isTa ? 'தொகை' : 'Amount'}</th>
                        <th className="py-2 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {expenses.slice(0, 12).map((e) => (
                        <tr key={e.id}>
                          <td className="py-2 pr-3 text-stone-600">
                            {String(e.expense_date || '').slice(0, 10)}
                            {e.offlinePending && (
                              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="py-2 pr-3 capitalize">{e.category}</td>
                          <td className="py-2 pr-3">{e.crop_name || '—'}</td>
                          <td className="py-2 pr-3 text-right font-medium">₹{Number(e.amount).toLocaleString('en-IN')}</td>
                          <td className="py-2 text-right">
                            {!e.offlinePending && (
                              <button
                                type="button"
                                onClick={() => handleDeleteExpense(e.id)}
                                className="text-stone-400 hover:text-red-600"
                                aria-label="Delete expense"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* Tab 3: Profit & Loss */}
      {tab === 'pnl' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardBody><p className="text-xs text-stone-500">{isTa ? 'மொத்த வருமானம்' : 'Total Income'}</p><p className="mt-1 text-2xl font-bold text-agri-700">₹{pnl.totalIncome.toLocaleString('en-IN')}</p></CardBody></Card>
            <Card><CardBody><p className="text-xs text-stone-500">{isTa ? 'மொத்த செலவு' : 'Total Expenses'}</p><p className="mt-1 text-2xl font-bold text-stone-900">₹{pnl.totalExpenses.toLocaleString('en-IN')}</p></CardBody></Card>
            <Card><CardBody><p className="text-xs text-stone-500">{isTa ? 'நிகர லாபம் / நஷ்டம்' : 'Net Profit / Loss'}</p><p className={`mt-1 text-2xl font-bold ${pnl.netProfit >= 0 ? 'text-agri-700' : 'text-red-600'}`}>₹{pnl.netProfit.toLocaleString('en-IN')}</p></CardBody></Card>
            <Card><CardBody><p className="text-xs text-stone-500">{isTa ? 'லாப விகிதம்' : 'Profit Margin'}</p><p className="mt-1 text-2xl font-bold text-stone-900">{pnl.margin}%</p></CardBody></Card>
          </div>

          <Card>
            <CardBody>
              <h3 className="mb-4 font-semibold text-stone-900">
                {isTa ? 'வகை வாரியான செலவுகள்' : 'Expenses by Category'}
              </h3>
              {pnl.categoryData.length === 0 ? (
                <p className="text-sm text-stone-500">{isTa ? 'விளக்கப்படத்திற்கு செலவுகளைச் சேர்க்கவும்.' : 'Add expenses to view your breakdown chart.'}</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pnl.categoryData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(val) => `₹${Number(val).toLocaleString('en-IN')}`} />
                      <Bar dataKey="amount" fill="#15803d" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* Tab 4: Alerts & Push Preferences */}
      {tab === 'alerts' && (
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-semibold text-stone-900">
                {isTa ? 'அறிவிப்பு & Push விருப்பங்கள்' : 'Notification & Push Preferences'}
              </h2>
              <span className="text-xs text-stone-500">
                Provider: <strong className="text-stone-700">{prefs.pushProvider}</strong>
              </span>
            </div>

            {[
              { key: 'weather_alerts', label: isTa ? 'வானிலை எச்சரிக்கைகள்' : 'Weather Alerts (Rain, Heat, Wind)' },
              { key: 'price_alerts', label: isTa ? 'சந்தை விலை அறிவிப்புகள்' : 'Market Price Notifications' },
              { key: 'order_updates', label: isTa ? 'ஆர்டர் நிலை அறிவிப்புகள்' : 'Marketplace Order Updates' },
              { key: 'expert_replies', label: isTa ? 'வல்லுநர் பதில்கள்' : 'Expert Consultation Replies' },
              { key: 'push_enabled', label: isTa ? 'புஷ் அறிவிப்புகளை இயக்கு (FCM தயார்நிலை)' : 'Enable Push Notifications (FCM Ready)' },
            ].map((item) => (
              <label key={item.key} className="flex cursor-pointer items-center justify-between rounded-lg border border-stone-200 px-4 py-3 text-sm">
                <span className="text-stone-800">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={(e) => handleSavePrefs({ ...prefs, [item.key]: e.target.checked })}
                  className="h-4 w-4 accent-agri-700"
                />
              </label>
            ))}
          </CardBody>
        </Card>
      )}

      {/* Tab 5: Government Schemes & Expert Consultation */}
      {tab === 'schemes' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {schemes.map((s) => (
              <Card key={s.code}>
                <CardBody className="flex h-full flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-agri-50 px-2.5 py-0.5 text-[11px] font-semibold text-agri-800">
                        {s.level}
                      </span>
                      <span className="text-[11px] uppercase tracking-wide text-stone-400">
                        {s.category}
                      </span>
                    </div>
                    <h3 className="font-semibold text-stone-900">{isTa ? s.name_ta : s.name_en}</h3>
                    <p className="text-sm text-stone-600">{isTa ? s.summary_ta : s.summary_en}</p>
                    <p className="text-xs text-stone-500">{isTa ? s.eligibility_note_ta : s.eligibility_note_en}</p>
                  </div>
                  <a
                    href={s.official_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-agri-700 hover:underline"
                  >
                    {isTa ? 'அதிகாரப்பூர்வ தளம்' : 'Visit Official Portal'}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </CardBody>
              </Card>
            ))}
          </div>

          <Card>
            <CardBody className="space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="h-5 w-5 text-agri-700" />
                <h2 className="text-lg font-semibold text-stone-900">
                  {isTa ? 'வேளாண் வல்லுநர் ஆலோசனை' : 'Agricultural Expert Consultation'}
                </h2>
              </div>
              <form onSubmit={handleSubmitConsultation} className="grid gap-3 sm:grid-cols-2">
                <input
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  placeholder={isTa ? 'பயிர்' : 'Crop name'}
                  value={consultForm.cropName}
                  onChange={(e) => setConsultForm({ ...consultForm, cropName: e.target.value })}
                  required
                />
                <input
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  placeholder={isTa ? 'தலைப்பு (எ.கா. இலைப் புள்ளி நோய்)' : 'Topic (e.g. Leaf blight control)'}
                  value={consultForm.topic}
                  onChange={(e) => setConsultForm({ ...consultForm, topic: e.target.value })}
                  required
                />
                <textarea
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm sm:col-span-2"
                  rows={3}
                  placeholder={isTa ? 'உங்கள் கேள்வியை விரிவாக எழுதவும்...' : 'Describe your farming issue or question...'}
                  value={consultForm.question}
                  onChange={(e) => setConsultForm({ ...consultForm, question: e.target.value })}
                  required
                />
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={!user}>
                    {isTa ? 'வல்லுநருக்கு அனுப்பு' : 'Submit to Expert'}
                  </Button>
                </div>
              </form>

              {consultations.length > 0 && (
                <div className="space-y-2 border-t border-stone-100 pt-4">
                  {consultations.map((c) => (
                    <div key={c.id} className="rounded-lg border border-stone-200 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-stone-900">{c.crop_name} — {c.topic}</p>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs capitalize">{c.status}</span>
                      </div>
                      <p className="mt-1 text-stone-600">{c.question}</p>
                      {c.expert_response && (
                        <p className="mt-2 rounded bg-agri-50 p-2 text-agri-900">
                          <strong>{isTa ? 'வல்லுநர் பதில்:' : 'Expert Reply:'}</strong> {c.expert_response}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
