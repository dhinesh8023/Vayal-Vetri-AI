import { useState, useEffect } from 'react';
import {
  Sprout,
  Camera,
  FlaskConical,
  Droplets,
  Bug,
  Calendar,
  TrendingUp,
  Info,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config/api';
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ErrorBanner } from '../components/ui/StateViews';

const CROP_OPTIONS = [
  'Tomato',
  'Paddy (ADT-43)',
  'Onion',
  'Turmeric (Finger)',
  'Brinjal',
  'Groundnut',
  'Potato',
];

const TABS = [
  { id: 'disease', en: 'Disease Detection', ta: 'நோய் கண்டறிதல்', icon: Camera },
  { id: 'recommend', en: 'Crop Advisor', ta: 'பயிர் பரிந்துரை', icon: Sprout },
  { id: 'soil', en: 'Soil & Fertilizer', ta: 'மண் & உரம்', icon: FlaskConical },
  { id: 'irrigation', en: 'Irrigation & Calendar', ta: 'பாசனம் & நாட்காட்டி', icon: Droplets },
  { id: 'pest', en: 'Pest & Yield', ta: 'பூச்சி & மகசூல்', icon: Bug },
];

export function SmartFarming() {
  const { lang } = useLanguage();
  const { token } = useAuth();
  const [tab, setTab] = useState('disease');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 1. Disease Detection state
  const [scanCrop, setScanCrop] = useState('Tomato');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [savedDiseaseReports, setSavedDiseaseReports] = useState([]);

  // 2. Crop Recommendation state
  const [recPh, setRecPh] = useState('6.5');
  const [recSeason, setRecSeason] = useState('kharif');
  const [recWater, setRecWater] = useState('medium');
  const [recSoil, setRecSoil] = useState('red');
  const [recLocation, setRecLocation] = useState('Dharmapuri');
  const [recTemp, setRecTemp] = useState('27');
  const [recRain, setRecRain] = useState('75');
  const [recHistory, setRecHistory] = useState('Onion');
  const [recResult, setRecResult] = useState(null);

  // 3. Soil & Fertilizer state
  const [soilCrop, setSoilCrop] = useState('Tomato');
  const [soilPh, setSoilPh] = useState('6.4');
  const [soilN, setSoilN] = useState('210');
  const [soilP, setSoilP] = useState('16');
  const [soilK, setSoilK] = useState('165');
  const [soilArea, setSoilArea] = useState('1');
  const [soilResult, setSoilResult] = useState(null);
  const [fertResult, setFertResult] = useState(null);

  // 4. Irrigation & Crop Calendar state
  const [irrCrop, setIrrCrop] = useState('Tomato');
  const [irrStage, setIrrStage] = useState('flowering');
  const [irrMoisture, setIrrMoisture] = useState('optimal');
  const [irrTemp, setIrrTemp] = useState('31');
  const [irrRainProb, setIrrRainProb] = useState('20');
  const [sowingDate, setSowingDate] = useState('2026-12-01');
  const [irrResult, setIrrResult] = useState(null);
  const [calendarResult, setCalendarResult] = useState(null);

  // 5. Pest & Yield state
  const [pestCrop, setPestCrop] = useState('Tomato');
  const [pestSymptoms, setPestSymptoms] = useState('yellowing leaves with white fly and curl');
  const [pestResult, setPestResult] = useState(null);
  const [yieldCrop, setYieldCrop] = useState('Tomato');
  const [yieldArea, setYieldArea] = useState('2');
  const [yieldSoil, setYieldSoil] = useState('good');
  const [yieldIrr, setYieldIrr] = useState('drip');
  const [yieldResult, setYieldResult] = useState(null);

  useEffect(() => {
    if (!token) return;
    apiClient
      .get('/v1/smart-farming/disease-reports', { token })
      .then((res) => setSavedDiseaseReports(res?.data?.reports || []))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setScanResult(null);
    setError('');
  };

  const handleDiseaseSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError(lang === 'ta' ? 'தயவுசெய்து இலைப் படத்தைத் தேர்ந்தெடுக்கவும்.' : 'Please choose a leaf photo first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      form.append('cropName', scanCrop);
      const baseOrigin = API_URL.replace(/\/api$/, '');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${baseOrigin}/api/v1/smart-farming/disease-detect`, {
        method: 'POST',
        headers,
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || 'Disease screening failed');
      setScanResult(json.data);
      if (token) {
        apiClient
          .get('/v1/smart-farming/disease-reports', { token })
          .then((r) => setSavedDiseaseReports(r?.data?.reports || []))
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCropRecommend = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const json = await apiClient.post(
        '/v1/smart-farming/crop-recommend',
        {
          soil_ph: Number(recPh),
          season: recSeason,
          water_availability: recWater,
          soil_type: recSoil,
          location: recLocation,
          temperature_c: recTemp ? Number(recTemp) : null,
          rainfall_mm: recRain ? Number(recRain) : null,
          historical_crops: recHistory
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        { token }
      );
      setRecResult(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSoilAndFert = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const sRes = await apiClient.post(
        '/v1/smart-farming/soil-analyze',
        {
          crop_name: soilCrop,
          ph: Number(soilPh),
          nitrogen: Number(soilN),
          phosphorus: Number(soilP),
          potassium: Number(soilK),
        },
        { token }
      );
      setSoilResult(sRes.data);
      const p = sRes.data.parameters;
      const fRes = await apiClient.post('/v1/smart-farming/fertilizer-recommend', {
        crop_name: soilCrop,
        area_acres: Number(soilArea) || 1,
        nitrogen_status: p.nitrogen_kg_ha.status,
        phosphorus_status: p.phosphorus_kg_ha.status,
        potassium_status: p.potassium_kg_ha.status,
      });
      setFertResult(fRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleIrrigationAndCalendar = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const [iRes, cRes] = await Promise.all([
        apiClient.post('/v1/smart-farming/irrigation-recommend', {
          crop_name: irrCrop,
          growth_stage: irrStage,
          soil_moisture: irrMoisture,
          temperature_c: Number(irrTemp) || 30,
          rain_probability_pct: Number(irrRainProb) || 0,
        }),
        apiClient.get(
          `/v1/smart-farming/crop-calendar?cropName=${encodeURIComponent(irrCrop)}&sowingDate=${encodeURIComponent(sowingDate)}`
        ),
      ]);
      setIrrResult(iRes.data);
      setCalendarResult(cRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePestIdentify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const json = await apiClient.post('/v1/smart-farming/pest-identify', {
        crop_name: pestCrop,
        symptoms: pestSymptoms,
      });
      setPestResult(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleYieldPredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const json = await apiClient.post('/v1/smart-farming/yield-predict', {
        crop_name: yieldCrop,
        area_acres: Number(yieldArea) || 1,
        soil_quality: yieldSoil,
        irrigation_type: yieldIrr,
      });
      setYieldResult(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <Sprout className="h-6 w-6 text-agri-600" />
            <span>{lang === 'ta' ? 'ஸ்மார்ட் விவசாய AI' : 'Smart Farming AI'}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {lang === 'ta'
              ? 'நோய் ஆய்வு, பயிர் பரிந்துரை, மண் பகுப்பாய்வு, பாசனம், பூச்சி மற்றும் மகசூல் கணிப்பு.'
              : 'Live FastAPI intelligence for disease screening, crop advice, soil/NPK, irrigation, pests, calendar, and yield estimates.'}
          </p>
        </div>
        <Badge variant="amber">
          {lang === 'ta' ? 'மதிப்பீடு — நிபுணர் உறுதிப்பாடு பரிந்துரை' : 'Estimates • Expert Verification Recommended'}
        </Badge>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {TABS.map(({ id, en, ta, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setError('');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              tab === id
                ? 'bg-agri-600 text-white'
                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{lang === 'ta' ? ta : en}</span>
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} />}

      {/* 1. Disease Detection */}
      {tab === 'disease' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title={lang === 'ta' ? 'இலை நோய் முதற்கட்ட ஆய்வு' : 'Crop Leaf Disease Screening'}
              subtitle="JPEG, PNG, or WebP up to 5 MB"
            />
            <CardBody>
              <form onSubmit={handleDiseaseSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Crop</label>
                  <select
                    value={scanCrop}
                    onChange={(e) => setScanCrop(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-agri-300 bg-agri-50/40 p-6 text-center hover:bg-agri-50">
                  <Camera className="mb-2 h-7 w-7 text-agri-600" />
                  <span className="text-sm font-medium text-stone-800">
                    {selectedFile ? selectedFile.name : 'Select or capture leaf photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Selected leaf preview"
                    className="h-44 w-full rounded-xl border border-stone-200 object-cover"
                  />
                )}

                <Button type="submit" disabled={loading}>
                  {loading ? 'Analyzing...' : 'Run Leaf Screening'}
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={lang === 'ta' ? 'ஆய்வு முடிவு' : 'Screening Result & Next Steps'} />
            <CardBody className="space-y-4">
              {!scanResult ? (
                <p className="text-sm text-stone-500">
                  Upload a daylight close-up leaf photo to see preliminary color/lesion-ratio screening, confidence band, and recommended next steps.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="amber">Severity: {scanResult.severity}</Badge>
                    <Badge variant="neutral">Mode: {scanResult.decode_mode}</Badge>
                    {scanResult.savedReportId && (
                      <Badge variant="green">Saved Report #{scanResult.savedReportId}</Badge>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {scanResult.predictions?.map((p) => (
                      <div key={p.condition} className="rounded-lg border border-stone-200 bg-stone-50 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-stone-900">
                            {lang === 'ta' ? p.condition_ta : p.condition}
                          </p>
                          <Badge variant="green">{Math.round(p.confidence * 100)}% conf.</Badge>
                        </div>
                        <p className="mt-1 text-xs text-stone-600">{p.basis}</p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1 text-xs text-stone-700">
                    <p className="font-semibold text-stone-900">Recommended Next Steps:</p>
                    <ul className="list-disc pl-5 space-y-1">
                      {scanResult.next_steps?.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{scanResult.model_info?.limitation}</span>
                  </p>
                </>
              )}

              {savedDiseaseReports.length > 0 && (
                <div className="border-t border-stone-100 pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase text-stone-500">
                    Recent Saved Reports
                  </p>
                  <div className="space-y-1.5 text-xs">
                    {savedDiseaseReports.slice(0, 3).map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded bg-stone-50 px-3 py-2">
                        <span>
                          <strong>{r.crop_name}</strong>: {r.prediction_label}
                        </span>
                        <span className="text-stone-500">
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* 2. Crop Recommendation */}
      {tab === 'recommend' && (
        <div className="space-y-5">
          <Card>
            <CardHeader title="Soil, Climate & Water Inputs" />
            <CardBody>
              <form onSubmit={handleCropRecommend} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input label="Location / District" value={recLocation} onChange={(e) => setRecLocation(e.target.value)} />
                <Input label="Soil pH" type="number" step="0.1" value={recPh} onChange={(e) => setRecPh(e.target.value)} />
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Season</label>
                  <select
                    value={recSeason}
                    onChange={(e) => setRecSeason(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="kharif">Kharif</option>
                    <option value="rabi">Rabi</option>
                    <option value="summer">Summer</option>
                    <option value="kuruvai">Kuruvai</option>
                    <option value="samba">Samba</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Water Availability</label>
                  <select
                    value={recWater}
                    onChange={(e) => setRecWater(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <Input label="Soil Type" value={recSoil} onChange={(e) => setRecSoil(e.target.value)} />
                <Input label="Avg Temp (°C)" type="number" value={recTemp} onChange={(e) => setRecTemp(e.target.value)} />
                <Input label="Rainfall (mm)" type="number" value={recRain} onChange={(e) => setRecRain(e.target.value)} />
                <Input label="Previous Crops (comma)" value={recHistory} onChange={(e) => setRecHistory(e.target.value)} />
                <div className="sm:col-span-2 lg:col-span-4">
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Evaluating...' : 'Recommend Best Crops'}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          {recResult && (
            <div className="space-y-3">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {recResult.recommendations?.map((item, idx) => (
                  <Card key={item.crop} className={`p-5 ${idx === 0 ? 'border-agri-300 bg-agri-50/50' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-stone-900">
                          {lang === 'ta' ? item.name_ta : item.crop}
                        </p>
                        <p className="text-xs text-stone-500">
                          {item.duration_days} days • Water: {item.water_need}
                        </p>
                      </div>
                      <Badge variant="green">{item.suitability_score}/100</Badge>
                    </div>
                    <ul className="mt-3 space-y-1 text-xs text-stone-700 list-disc pl-4">
                      {item.reasons?.slice(0, 3).map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                    {item.risks?.length > 0 && (
                      <p className="mt-2 text-xs text-amber-700">Note: {item.risks[0]}</p>
                    )}
                  </Card>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-xs text-stone-500">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>{recResult.disclaimer}</span>
              </p>
            </div>
          )}
        </div>
      )}

      {/* 3. Soil Analysis & Fertilizer */}
      {tab === 'soil' && (
        <div className="space-y-5">
          <Card>
            <CardHeader title="Soil Test Readings (Soil Health Card)" />
            <CardBody>
              <form onSubmit={handleSoilAndFert} className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Crop</label>
                  <select
                    value={soilCrop}
                    onChange={(e) => setSoilCrop(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <Input label="pH" type="number" step="0.1" value={soilPh} onChange={(e) => setSoilPh(e.target.value)} />
                <Input label="N (kg/ha)" type="number" value={soilN} onChange={(e) => setSoilN(e.target.value)} />
                <Input label="P (kg/ha)" type="number" value={soilP} onChange={(e) => setSoilP(e.target.value)} />
                <Input label="K (kg/ha)" type="number" value={soilK} onChange={(e) => setSoilK(e.target.value)} />
                <Input label="Area (Acres)" type="number" step="0.1" value={soilArea} onChange={(e) => setSoilArea(e.target.value)} />
                <div className="sm:col-span-3 lg:col-span-6">
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Analyzing...' : 'Analyze Soil & Fertilizer Plan'}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          {soilResult && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Soil Nutrient Status" />
                <CardBody className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {Object.entries(soilResult.parameters || {})
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k} className="rounded-lg border border-stone-200 p-3">
                          <p className="text-xs text-stone-500 uppercase">{k.replace(/_/g, ' ')}</p>
                          <p className="font-bold text-stone-900">{v.value}</p>
                          <Badge variant={v.status === 'optimal' ? 'green' : 'amber'}>{v.status}</Badge>
                        </div>
                      ))}
                  </div>
                  <ul className="list-disc pl-5 text-xs text-stone-700 space-y-1">
                    {soilResult.guidance?.map((g) => (
                      <li key={g}>{g}</li>
                    ))}
                  </ul>
                </CardBody>
              </Card>

              {fertResult && (
                <Card>
                  <CardHeader title="Split NPK Fertilizer Reference" />
                  <CardBody className="space-y-3 text-sm">
                    <div className="flex gap-3">
                      <Badge variant="green">N: {fertResult.estimated_nutrients_kg.nitrogen} kg</Badge>
                      <Badge variant="green">P: {fertResult.estimated_nutrients_kg.phosphorus} kg</Badge>
                      <Badge variant="green">K: {fertResult.estimated_nutrients_kg.potassium} kg</Badge>
                    </div>
                    <ul className="list-disc pl-5 text-xs text-stone-700 space-y-1.5">
                      {fertResult.schedule?.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                    <p className="text-xs text-amber-800">{fertResult.disclaimer}</p>
                  </CardBody>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. Irrigation & Crop Calendar */}
      {tab === 'irrigation' && (
        <div className="space-y-5">
          <Card>
            <CardHeader title="Irrigation Schedule & Crop Calendar" />
            <CardBody>
              <form onSubmit={handleIrrigationAndCalendar} className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Crop</label>
                  <select
                    value={irrCrop}
                    onChange={(e) => setIrrCrop(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Growth Stage</label>
                  <select
                    value={irrStage}
                    onChange={(e) => setIrrStage(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="vegetative">Vegetative</option>
                    <option value="flowering">Flowering</option>
                    <option value="fruiting">Fruiting</option>
                    <option value="maturity">Maturity</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Moisture</label>
                  <select
                    value={irrMoisture}
                    onChange={(e) => setIrrMoisture(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="dry">Dry</option>
                    <option value="optimal">Optimal</option>
                    <option value="wet">Wet</option>
                  </select>
                </div>
                <Input label="Temp (°C)" type="number" value={irrTemp} onChange={(e) => setIrrTemp(e.target.value)} />
                <Input label="Rain Prob (%)" type="number" value={irrRainProb} onChange={(e) => setIrrRainProb(e.target.value)} />
                <Input label="Sowing Date" type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} />
                <div className="sm:col-span-3 lg:col-span-6">
                  <Button type="submit" disabled={loading}>
                    <Calendar className="h-4 w-4" />
                    <span>{loading ? 'Loading...' : 'Generate Schedule & Calendar'}</span>
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {irrResult && (
              <Card>
                <CardHeader title="Irrigation Guidance" action={<Badge variant="green">{irrResult.action}</Badge>} />
                <CardBody className="space-y-2 text-sm">
                  <p className="font-semibold text-stone-900">{irrResult.summary}</p>
                  <p className="text-xs text-agri-800">Method: {irrResult.recommended_method}</p>
                  <ul className="list-disc pl-5 text-xs text-stone-600">
                    {irrResult.tips?.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            )}
            {calendarResult && (
              <Card>
                <CardHeader title={`${calendarResult.crop} (${calendarResult.duration_days} days)`} />
                <CardBody className="space-y-2">
                  {calendarResult.stages?.map((st) => (
                    <div key={st.stage_en} className="flex items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-xs">
                      <span className="font-medium text-stone-900">
                        {lang === 'ta' ? st.stage_ta : st.stage_en}
                      </span>
                      <span className="text-stone-500">
                        Day {st.start_day}–{st.end_day}
                        {st.start_date ? ` (${st.start_date})` : ''}
                      </span>
                    </div>
                  ))}
                </CardBody>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* 5. Pest Identification & Yield Prediction */}
      {tab === 'pest' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Pest Symptom Identification (IPM)" />
            <CardBody className="space-y-4">
              <form onSubmit={handlePestIdentify} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Crop</label>
                  <select
                    value={pestCrop}
                    onChange={(e) => setPestCrop(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={pestSymptoms}
                  onChange={(e) => setPestSymptoms(e.target.value)}
                  placeholder="Describe symptoms (e.g. yellowing leaves, white fly, bored fruit, leaf curl)..."
                  className="w-full rounded-lg border border-stone-300 p-2.5 text-sm"
                />
                <Button type="submit" disabled={loading}>Identify Pest Candidates</Button>
              </form>

              {pestResult && (
                <div className="space-y-2.5 pt-2">
                  {pestResult.matches?.map((m) => (
                    <div key={m.pest} className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-stone-900">
                          {lang === 'ta' ? m.pest_ta : m.pest}
                        </span>
                        <Badge variant="amber">{Math.round(m.confidence * 100)}% match</Badge>
                      </div>
                      <ul className="mt-1.5 list-disc pl-4 space-y-0.5 text-stone-700">
                        {m.ipm_steps?.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <p className="text-[11px] text-amber-800">{pestResult.disclaimer}</p>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Estimated Yield Prediction" />
            <CardBody className="space-y-4">
              <form onSubmit={handleYieldPredict} className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Crop</label>
                  <select
                    value={yieldCrop}
                    onChange={(e) => setYieldCrop(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    {CROP_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <Input label="Area (Acres)" type="number" step="0.1" value={yieldArea} onChange={(e) => setYieldArea(e.target.value)} />
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Soil Quality</label>
                  <select
                    value={yieldSoil}
                    onChange={(e) => setYieldSoil(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="poor">Poor</option>
                    <option value="average">Average</option>
                    <option value="good">Good</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">Irrigation</label>
                  <select
                    value={yieldIrr}
                    onChange={(e) => setYieldIrr(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="drip">Drip</option>
                    <option value="canal">Canal / Well</option>
                    <option value="rainfed">Rainfed</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={loading}>
                    <TrendingUp className="h-4 w-4" />
                    <span>Estimate Yield Range</span>
                  </Button>
                </div>
              </form>

              {yieldResult && yieldResult.status === 'ok' && (
                <div className="rounded-xl border border-agri-200 bg-agri-50/60 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-agri-800 text-xs font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Estimated Total Harvest ({yieldResult.area_acres} acres)</span>
                  </div>
                  <p className="text-2xl font-bold text-agri-900">
                    {Number(yieldResult.estimated_total_yield_kg).toLocaleString()} kg
                  </p>
                  <p className="text-xs text-stone-600">
                    Range: {Number(yieldResult.estimated_range_kg.low).toLocaleString()} –{' '}
                    {Number(yieldResult.estimated_range_kg.high).toLocaleString()} kg (
                    {Math.round(yieldResult.confidence * 100)}% conf.)
                  </p>
                  <p className="text-[11px] text-amber-800">{yieldResult.disclaimer}</p>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
