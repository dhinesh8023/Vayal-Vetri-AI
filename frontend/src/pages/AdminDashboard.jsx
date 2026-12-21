import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Store,
  Flag,
  ShieldAlert,
  CheckCircle2,
  Ban,
  Database,
  Sprout,
  Cpu,
  Upload,
  Plus,
  Edit3,
  ShoppingBag,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/ui/StatCard';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'User Management' },
  { id: 'marketData', label: 'Market Data' },
  { id: 'crops', label: 'Crop Management' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'ai', label: 'AI Monitoring' },
];

export function AdminDashboard() {
  const { t } = useLanguage();
  const { token } = useAuth();
  const d = t.dashboards.admin;

  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // User filter
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  // Market data import
  const [importText, setImportText] = useState(
    'cropName,marketName,minPrice,maxPrice,modalPrice,sourceDate,unit\nTomato,Thanjavur Regulated Market,1800,2200,2000,2026-12-20,quintal'
  );
  const [importSource, setImportSource] = useState('AGMARKNET CSV Import');
  const [importIsDemo, setImportIsDemo] = useState(true);
  const [importReport, setImportReport] = useState(null);

  // Crop management
  const [cropNameEn, setCropNameEn] = useState('');
  const [cropNameTa, setCropNameTa] = useState('');
  const [cropCategory, setCropCategory] = useState('Vegetables');
  const [cropUnit, setCropUnit] = useState('quintal');
  const [editingCropId, setEditingCropId] = useState(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load admin overview');
      setOverview(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleToggleSuspend = async (userId, suspend) => {
    setNotice('');
    setError('');
    const res = await fetch(`${API_URL}/admin/users/${userId}/suspend`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ suspend }),
    });
    const json = await res.json();
    if (res.ok) {
      setNotice(json.message);
      loadOverview();
    } else setError(json.error);
  };

  const handleToggleVerify = async (userId, verified) => {
    setNotice('');
    const res = await fetch(`${API_URL}/admin/users/${userId}/verify`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ verified }),
    });
    const json = await res.json();
    if (res.ok) {
      setNotice(json.message);
      loadOverview();
    }
  };

  const handleImportDataset = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    setImportReport(null);

    try {
      let records = [];
      const trimmed = importText.trim();
      if (trimmed.startsWith('[')) {
        records = JSON.parse(trimmed);
      } else {
        const lines = trimmed.split(/\r?\n/).filter(Boolean);
        const headers = lines[0].split(',').map((h) => h.trim());
        records = lines.slice(1).map((line) => {
          const vals = line.split(',').map((v) => v.trim());
          const obj = {};
          headers.forEach((h, i) => {
            obj[h] = vals[i];
          });
          return obj;
        });
      }

      const res = await fetch(`${API_URL}/admin/market-prices/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ records, sourceName: importSource, isDemo: importIsDemo }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Import failed');
      setImportReport(json);
      setNotice(json.message);
      loadOverview();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveCrop = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    const url = editingCropId
      ? `${API_URL}/admin/crops/${editingCropId}`
      : `${API_URL}/admin/crops`;
    const method = editingCropId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        nameEn: cropNameEn,
        nameTa: cropNameTa,
        category: cropCategory,
        defaultUnit: cropUnit,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setNotice(json.message);
      setCropNameEn('');
      setCropNameTa('');
      setEditingCropId(null);
      loadOverview();
    } else setError(json.error);
  };

  const handleModerateListing = async (id, moderationStatus) => {
    setNotice('');
    const res = await fetch(`${API_URL}/admin/listings/${id}/moderate`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ moderationStatus }),
    });
    const json = await res.json();
    if (res.ok) {
      setNotice(json.message);
      loadOverview();
    }
  };

  if (loading) {
    return <p className="py-10 text-center text-sm text-stone-500">Loading admin dashboard...</p>;
  }

  const stats = overview?.stats || {};
  const filteredUsers = (overview?.users || []).filter(
    (u) => userRoleFilter === 'all' || u.role === userRoleFilter
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{d.title}</h1>
        <p className="text-sm text-stone-500">{d.subtitle}</p>
      </div>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-agri-600 text-white'
                : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-lg border border-agri-200 bg-agri-50 px-4 py-3 text-sm text-agri-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 1. Overview */}
      {activeTab === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard title="Total Farmers" value={String(stats.totalFarmers ?? 0)} icon={Users} />
          <StatCard title="Total Buyers" value={String(stats.totalBuyers ?? 0)} icon={ShoppingBag} />
          <StatCard title="Produce Listings" value={String(stats.totalListings ?? 0)} icon={Flag} />
          <StatCard title="Available Markets" value={String(stats.totalMarkets ?? 0)} icon={Store} />
          <StatCard title="Price Records" value={String(stats.totalPriceRecords ?? 0)} icon={Database} />
        </div>
      )}

      {/* 2. User Management */}
      {activeTab === 'users' && (
        <Card>
          <CardHeader
            title="User Management"
            action={
              <div className="flex gap-1.5">
                {['all', 'farmer', 'buyer'].map((r) => (
                  <Button
                    key={r}
                    size="sm"
                    variant={userRoleFilter === r ? 'primary' : 'outline'}
                    onClick={() => setUserRoleFilter(r)}
                  >
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </Button>
                ))}
              </div>
            }
          />
          <CardBody className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-stone-900">{u.display_name}</td>
                    <td className="px-4 py-3 capitalize text-stone-600">{u.role}</td>
                    <td className="px-4 py-3 text-stone-600">{u.location}</td>
                    <td className="px-4 py-3 text-stone-600">{u.mobile_number}</td>
                    <td className="px-4 py-3 space-x-1">
                      <Badge variant={u.is_suspended ? 'amber' : 'green'}>
                        {u.is_suspended ? 'Suspended' : 'Active'}
                      </Badge>
                      {u.is_verified && <Badge variant="green">Verified</Badge>}
                    </td>
                    <td className="px-4 py-3">
                      {u.role !== 'admin' && (
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleVerify(u.id, !u.is_verified)}
                          >
                            {u.is_verified ? 'Unverify' : 'Verify'}
                          </Button>
                          <Button
                            size="sm"
                            variant={u.is_suspended ? 'outline' : 'ghost'}
                            className={u.is_suspended ? '' : 'text-red-600'}
                            onClick={() => handleToggleSuspend(u.id, !u.is_suspended)}
                          >
                            {u.is_suspended ? (
                              <>
                                <ShieldAlert className="h-3.5 w-3.5" />
                                <span>Reinstate</span>
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                <span>Suspend</span>
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      {/* 3. Market Data Management */}
      {activeTab === 'marketData' && (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Upload Market Price Dataset (CSV or JSON)" />
            <CardBody>
              <form onSubmit={handleImportDataset} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Data Source Name"
                    value={importSource}
                    onChange={(e) => setImportSource(e.target.value)}
                    required
                  />
                  <div className="flex items-center gap-2 pt-7">
                    <input
                      id="import-demo"
                      type="checkbox"
                      checked={importIsDemo}
                      onChange={(e) => setImportIsDemo(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 text-agri-600"
                    />
                    <label htmlFor="import-demo" className="text-sm text-stone-700">
                      Label imported records as Demo / Historical
                    </label>
                  </div>
                </div>
                <textarea
                  rows={5}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 p-3 font-mono text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit">
                    <Upload className="h-4 w-4" />
                    <span>Import & Validate Records</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      setNotice('');
                      setError('');
                      const res = await fetch(`${API_URL}/admin/market-prices/sync-agmarknet`, {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ state: 'Tamil Nadu' }),
                      });
                      const json = await res.json();
                      if (res.ok) {
                        setNotice(`AGMARKNET synced: ${json.insertedCount} inserted.`);
                        loadOverview();
                      } else {
                        setError(json.error || 'AGMARKNET sync unavailable.');
                      }
                    }}
                  >
                    <span>Sync AGMARKNET (data.gov.in)</span>
                  </Button>
                </div>
              </form>

              {importReport && (
                <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm space-y-1">
                  <p className="font-semibold text-agri-800">
                    Inserted: {importReport.insertedCount}
                  </p>
                  <p className="text-amber-700">
                    Duplicates skipped: {importReport.duplicateRecords?.length || 0}
                  </p>
                  <p className="text-red-700">
                    Invalid records rejected: {importReport.invalidRecords?.length || 0}
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Recent Market Price Records" />
            <CardBody className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Crop</th>
                    <th className="px-4 py-3">Market</th>
                    <th className="px-4 py-3">Modal Price</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {(overview?.marketPrices || []).map((mp) => (
                    <tr key={mp.id}>
                      <td className="px-4 py-3 font-medium">{mp.name_en}</td>
                      <td className="px-4 py-3 text-stone-600">{mp.market_name}</td>
                      <td className="px-4 py-3 font-semibold text-agri-700">
                        ₹{Number(mp.modal_price).toLocaleString()} / {mp.unit}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-stone-600 block">{mp.source_name}</span>
                        <Badge variant={mp.is_demo ? 'amber' : 'green'}>
                          {mp.is_demo ? 'Demo' : 'Verified'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600">
                        {new Date(mp.source_date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </div>
      )}

      {/* 4. Crop Management */}
      {activeTab === 'crops' && (
        <div className="space-y-6">
          <Card>
            <CardHeader title={editingCropId ? 'Edit Crop' : 'Add New Crop'} />
            <CardBody>
              <form onSubmit={handleSaveCrop} className="grid gap-4 sm:grid-cols-4">
                <Input
                  label="Crop Name (English)"
                  value={cropNameEn}
                  onChange={(e) => setCropNameEn(e.target.value)}
                  required
                />
                <Input
                  label="Crop Name (Tamil)"
                  value={cropNameTa}
                  onChange={(e) => setCropNameTa(e.target.value)}
                  required
                />
                <Input
                  label="Category"
                  value={cropCategory}
                  onChange={(e) => setCropCategory(e.target.value)}
                  required
                />
                <Input
                  label="Default Unit"
                  value={cropUnit}
                  onChange={(e) => setCropUnit(e.target.value)}
                  required
                />
                <div className="sm:col-span-4 flex gap-2">
                  <Button type="submit">
                    <Plus className="h-4 w-4" />
                    <span>{editingCropId ? 'Update Crop' : 'Add Crop'}</span>
                  </Button>
                  {editingCropId && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setEditingCropId(null);
                        setCropNameEn('');
                        setCropNameTa('');
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Configured Crops" />
            <CardBody className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3">English Name</th>
                    <th className="px-4 py-3">Tamil Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {(overview?.crops || []).map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        <span className="inline-flex items-center gap-1.5">
                          <Sprout className="h-4 w-4 text-agri-600" />
                          {c.name_en}
                        </span>
                      </td>
                      <td className="px-4 py-3">{c.name_ta}</td>
                      <td className="px-4 py-3">{c.category}</td>
                      <td className="px-4 py-3">{c.default_unit}</td>
                      <td className="px-4 py-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingCropId(c.id);
                            setCropNameEn(c.name_en);
                            setCropNameTa(c.name_ta);
                            setCropCategory(c.category);
                            setCropUnit(c.default_unit);
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </div>
      )}

      {/* 5. Marketplace Management */}
      {activeTab === 'marketplace' && (
        <Card>
          <CardHeader title="Marketplace Listings & Reported Content" />
          <CardBody className="overflow-x-auto p-0">
            {!overview?.listings?.length ? (
              <p className="p-5 text-sm text-stone-500">No marketplace listings found.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Crop</th>
                    <th className="px-4 py-3">Farmer</th>
                    <th className="px-4 py-3">District</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Status / Report</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {overview.listings.map((item) => (
                    <tr key={item.id} className={item.is_reported ? 'bg-amber-50/50' : ''}>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {item.name_en} ({item.quantity} {item.unit})
                      </td>
                      <td className="px-4 py-3 text-stone-600">{item.farmer_name || 'Farmer'}</td>
                      <td className="px-4 py-3 text-stone-600">{item.district}</td>
                      <td className="px-4 py-3 font-semibold text-agri-700">
                        ₹{Number(item.expected_price).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={item.moderation_status === 'active' ? 'green' : 'amber'}>
                          {item.moderation_status}
                        </Badge>
                        {item.is_reported && (
                          <p className="mt-1 text-xs text-red-700">
                            Reported: {item.report_reason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {item.moderation_status !== 'active' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleModerateListing(item.id, 'active')}
                            >
                              Approve
                            </Button>
                          )}
                          {item.moderation_status !== 'removed' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600"
                              onClick={() => handleModerateListing(item.id, 'removed')}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      )}

      {/* 6. AI Monitoring */}
      {activeTab === 'ai' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Forecasting Service & Algorithms" />
            <CardBody className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-stone-600">FastAPI AI Service</span>
                <Badge
                  variant={
                    overview?.aiMonitoring?.aiServiceHealth === 'online' ? 'green' : 'amber'
                  }
                >
                  {overview?.aiMonitoring?.aiServiceHealth || 'unknown'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-600">Latest Market Dataset Date</span>
                <span className="font-medium text-stone-900">
                  {stats.latestPriceDate
                    ? new Date(stats.latestPriceDate).toLocaleDateString()
                    : 'No records'}
                </span>
              </div>
              <div>
                <p className="text-stone-600 mb-1">Compared Models</p>
                <div className="flex flex-wrap gap-1.5">
                  {(overview?.aiMonitoring?.supportedAlgorithms || []).map((m) => (
                    <Badge key={m} variant="green">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-stone-600 mb-1">Validation Metrics</p>
                <div className="flex flex-wrap gap-1.5">
                  {(overview?.aiMonitoring?.evaluationMetrics || []).map((m) => (
                    <Badge key={m} variant="neutral">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Stored Forecast Runs" />
            <CardBody className="space-y-3 text-sm">
              {!overview?.aiMonitoring?.models?.length ? (
                <p className="text-stone-500">No forecast runs stored in PostgreSQL yet.</p>
              ) : (
                overview.aiMonitoring.models.map((mod) => (
                  <div
                    key={mod.model_version}
                    className="flex items-center justify-between border-b border-stone-100 pb-2 last:border-0"
                  >
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-agri-600" />
                      <span className="font-medium">{mod.model_version}</span>
                    </div>
                    <span className="text-xs text-stone-500">
                      {mod.forecast_count} forecasts •{' '}
                      {new Date(mod.last_run).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title="System Activity & Error Monitoring" />
            <CardBody className="space-y-2 text-xs">
              {!overview?.systemLogs?.length ? (
                <p className="text-stone-500">No system activity or errors recorded yet.</p>
              ) : (
                overview.systemLogs.map((log, idx) => (
                  <div
                    key={log.id || idx}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2 last:border-0"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant={log.level === 'error' ? 'amber' : 'green'}>
                        {log.level}
                      </Badge>
                      <span className="font-medium text-stone-800">[{log.category}]</span>
                      <span className="text-stone-600">{log.message}</span>
                    </div>
                    <span className="text-stone-400">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
