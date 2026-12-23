import { useState, useEffect } from 'react';
import {
  Sprout,
  Droplets,
  Bug,
  FlaskConical,
  Camera,
  Calendar,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorBanner } from '../components/ui/StateViews';

const CROP_GUIDES = {
  Tomato: {
    seasonEn: 'June–July (Kharif) & Nov–Dec (Rabi)',
    seasonTa: 'ஜூன்–ஜூலை & நவம்பர்–டிசம்பர்',
    irrigationEn: 'Drip / furrow every 5–7 days; avoid waterlogging during flowering.',
    irrigationTa: '5–7 நாட்களுக்கு ஒருமுறை சொட்டு நீர்; பூக்கும் பருவத்தில் தேங்காமல் பார்த்துக்கொள்ளவும்.',
    fertilizerEn: 'Basal FYM 25 t/ha; split N:P:K (75:100:50 kg/ha reference schedule).',
    fertilizerTa: 'அடி உரம் தொழுவுரம் 25 டன்/ஹெக்டர்; N:P:K (75:100:50 கி.கி/ஹெக்டர்) பிரித்து இடவும்.',
    harvestEn: '65–80 days after transplanting depending on hybrid.',
    harvestTa: 'நடவு செய்த 65–80 நாட்களில் அறுவடை.',
  },
  Onion: {
    seasonEn: 'May–June & Oct–Nov (Bellary / Small Onion)',
    seasonTa: 'மே–ஜூன் & அக்டோபர்–நவம்பர்',
    irrigationEn: 'Light irrigation every 6–8 days; withhold 10 days before harvest.',
    irrigationTa: '6–8 நாட்களுக்கு ஒருமுறை லேசான பாசனம்; அறுவடைக்கு 10 நாட்கள் முன் நிறுத்தவும்.',
    fertilizerEn: 'Sulphur-enriched basal dose with N:P:K (60:60:30 kg/ha reference).',
    fertilizerTa: 'சல்பர் மற்றும் N:P:K (60:60:30 கி.கி/ஹெக்டர்) அடி உரம்.',
    harvestEn: '90–110 days when 50% tops fall over.',
    harvestTa: '50% தாள்கள் சாய்ந்தவுடன் 90–110 நாட்களில் அறுவடை.',
  },
  Paddy: {
    seasonEn: 'Kuruvai (Jun–Jul), Samba (Aug), Navarai (Dec–Jan)',
    seasonTa: 'குறுவை (ஜூன்–ஜூலை), சம்பா (ஆகஸ்ட்), நவரை (டிச–ஜன)',
    irrigationEn: 'Alternate Wetting & Drying (2–5 cm thin film until grain dough stage).',
    irrigationTa: 'மாற்று நனைப்பு மற்றும் காய்ச்சல் முறை (2–5 செ.மீ நீர்).',
    fertilizerEn: 'Apply Nitrogen in 3–4 splits based on Leaf Colour Chart; Zinc sulphate basal.',
    fertilizerTa: 'இலை வண்ண அட்டை அடிப்படையில் தழைச்சத்து பிரித்து இடவும்; துத்தநாக சல்பேட்.',
    harvestEn: '105–135 days depending on short/medium variety.',
    harvestTa: 'ரகத்தைப் பொறுத்து 105–135 நாட்களில் அறுவடை.',
  },
  Turmeric: {
    seasonEn: 'May–June planting with onset of monsoon',
    seasonTa: 'மே–ஜூன் பருவமழை தொடக்கத்தில் நடவு',
    irrigationEn: '15–20 irrigations spaced 7–10 days based on soil moisture.',
    irrigationTa: 'மண் ஈரப்பதத்திற்கு ஏற்ப 7–10 நாட்களுக்கு ஒருமுறை பாசனம்.',
    fertilizerEn: 'Mulching with green leaves + split Potash & Boron micronutrient spray.',
    fertilizerTa: 'பசுந்தழை மூடாக்கு + பொட்டாஷ் மற்றும் போரான் நுண்ணூட்டத் தெளிப்பு.',
    harvestEn: '8–9 months when leaves dry completely.',
    harvestTa: 'இலைகள் காய்ந்த 8–9 மாதங்களில் அறுவடை.',
  },
};

const DEFAULT_GUIDE = {
  seasonEn: 'Check district agro-climatic sowing window with local Uzhavar Maiyam',
  seasonTa: 'உள்ளூர் உழவர் மையத்தின் பருவக்கால விதைப்பு அட்டவணையைப் பார்க்கவும்',
  irrigationEn: 'Irrigate based on critical root-zone moisture rather than fixed calendar.',
  irrigationTa: 'வேர் மண்டல ஈரப்பதத்திற்கு ஏற்ப நீர் பாய்ச்சவும்.',
  fertilizerEn: 'Soil-test-based NPK + organic compost is recommended before basal application.',
  fertilizerTa: 'மண் பரிசோதனை அடிப்படையில் NPK மற்றும் இயற்கை உரம் இடவும்.',
  harvestEn: 'Harvest at physiological maturity for lower post-harvest shrinkage.',
  harvestTa: 'முதிர்ச்சி பருவத்தில் அறுவடை செய்வது இழப்பைக் குறைக்கும்.',
};

const txtMap = {
  en: {
    title: 'Smart Farming Intelligence',
    subtitle:
      'Crop cultivation schedules, soil checklist planner, and Phase 4 Disease Scan preview interface.',
    previewBadge: 'Reference Guide + Phase 4 AI Preview',
    cropsHeader: 'Select Crop Guide (Live DB Crops)',
    season: 'Sowing Window',
    irrigation: 'Irrigation Practice',
    fertilizer: 'Nutrient Reference',
    harvest: 'Harvest Timing',
    refNote: 'General Tamil Nadu agronomy reference guide (not individualized soil prescription).',
    soilTitle: 'Soil Health & Moisture Planner',
    soilSub: 'Interactive self-check before fertilizer or sowing decisions',
    soilPh: 'Last Soil pH Reading',
    soilMoisture: 'Field Moisture Condition',
    soilCheckResult: 'Checklist Summary',
    diseaseTitle: 'Crop Disease Scanner (UI Preview)',
    diseaseSub: 'Live leaf image upload preview; CNN AI diagnosis model launches in Phase 4.',
    uploadLabel: 'Select crop leaf photo (local browser preview only)',
    comingSoonNote:
      'Automated disease classification inference is scheduled for Phase 4. Consult your local agricultural officer for urgent symptoms.',
  },
  ta: {
    title: 'ஸ்மார்ட் விவசாய நுண்ணறிவு',
    subtitle:
      'பயிர் சாகுபடி கால அட்டவணை, மண் ஆரோக்கிய சரிபார்ப்பு மற்றும் கட்டம் 4 நோய் கண்டறிதல் முன்னோட்டம்.',
    previewBadge: 'வழிகாட்டி + கட்டம் 4 AI முன்னோட்டம்',
    cropsHeader: 'பயிர் வழிகாட்டியைத் தேர்ந்தெடுக்கவும்',
    season: 'விதைப்பு பருவம்',
    irrigation: 'நீர்ப்பாசன முறை',
    fertilizer: 'உரப் பரிந்துரை',
    harvest: 'அறுவடை காலம்',
    refNote: 'பொதுவான வேளாண் வழிகாட்டி தகவல் (மண் பரிசோதனைக்கு மாற்றாகாது).',
    soilTitle: 'மண் ஆரோக்கியம் & ஈரப்பதம் திட்டமிடல்',
    soilSub: 'உரமிடும் முன் எளிய சுய சரிபார்ப்பு',
    soilPh: 'கடைசி மண் pH அளவு',
    soilMoisture: 'வயல் ஈரப்பத நிலை',
    soilCheckResult: 'சரிபார்ப்பு சுருக்கம்',
    diseaseTitle: 'பயிர் நோய் ஸ்கேனர் (UI முன்னோட்டம்)',
    diseaseSub: 'இலை புகைப்பட முன்னோட்டம்; AI நோய் கணிப்பு மாதிரி கட்டம் 4-ல் இணைக்கப்படும்.',
    uploadLabel: 'இலைப் புகைப்படத்தைத் தேர்ந்தெடுக்கவும் (உள்ளூர் முன்னோட்டம்)',
    comingSoonNote:
      'தானியங்கி நோய் கண்டறிதல் கட்டம் 4-ல் அறிமுகப்படுத்தப்படும். அவசர அறிகுறிகளுக்கு வேளாண் அலுவலரை அணுகவும்.',
  },
};

export function SmartFarming() {
  const { lang } = useLanguage();
  const txt = txtMap[lang];

  const [crops, setCrops] = useState([]);
  const [selectedCropName, setSelectedCropName] = useState('Tomato');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactive soil self-check
  const [soilPh, setSoilPh] = useState('6.8');
  const [moisture, setMoisture] = useState('optimal');

  // Local leaf preview URL (Phase 4 UI readiness)
  const [previewUrl, setPreviewUrl] = useState('');
  const [fileName, setFileName] = useState('');

  const loadCrops = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiClient.get('/mandi/crops');
      const list = data.crops || [];
      setCrops(list);
      if (list.length > 0 && !list.some((c) => c.name_en.includes(selectedCropName))) {
        setSelectedCropName(list[0].name_en);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCrops();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setFileName(file.name);
  };

  const matchedKey = Object.keys(CROP_GUIDES).find((key) =>
    selectedCropName.toLowerCase().includes(key.toLowerCase())
  );
  const guide = matchedKey ? CROP_GUIDES[matchedKey] : DEFAULT_GUIDE;

  const phNum = Number(soilPh);
  const phStatus =
    Number.isNaN(phNum) || !soilPh
      ? lang === 'ta'
        ? 'சரியான pH மதிப்பை உள்ளிடவும்'
        : 'Enter a valid soil pH value'
      : phNum < 5.8
      ? lang === 'ta'
        ? 'அமிலத் தன்மை (சுண்ணாம்பு / டோலமைட் ஆலோசனை பெறவும்)'
        : 'Acidic range (< 5.8): Consider soil amendment testing before basal fertilizers'
      : phNum > 7.8
      ? lang === 'ta'
        ? 'காரத் தன்மை (ஜிப்சம் & இயற்கை உரம் பரிசீலிக்கவும்)'
        : 'Alkaline range (> 7.8): Check gypsum & organic matter requirement'
      : lang === 'ta'
      ? 'பெரும்பாலான பயிர்களுக்கு ஏற்ற நடுநிலை pH (5.8 – 7.8)'
      : 'Ideal neutral range (5.8 – 7.8) for most field crops';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <Sprout className="h-6 w-6 text-agri-600" />
            <span>{txt.title}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">{txt.subtitle}</p>
        </div>
        <Badge variant="amber">{txt.previewBadge}</Badge>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadCrops} />}

      {loading ? (
        <LoadingState message={lang === 'ta' ? 'பயிர் தகவல்கள் ஏற்றப்படுகின்றன...' : 'Loading crops...'} />
      ) : (
        <Card>
          <CardHeader
            title={txt.cropsHeader}
            action={
              <select
                value={selectedCropName}
                onChange={(e) => setSelectedCropName(e.target.value)}
                aria-label={txt.cropsHeader}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-800"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.name_en}>
                    {lang === 'ta' ? c.name_ta : c.name_en}
                  </option>
                ))}
              </select>
            }
          />
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-agri-100 bg-agri-50/40 p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-agri-700">
                  <Calendar className="h-4 w-4" />
                  <span>{txt.season}</span>
                </div>
                <p className="text-sm text-stone-800">
                  {lang === 'ta' ? guide.seasonTa : guide.seasonEn}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-agri-700">
                  <Droplets className="h-4 w-4" />
                  <span>{txt.irrigation}</span>
                </div>
                <p className="text-sm text-stone-800">
                  {lang === 'ta' ? guide.irrigationTa : guide.irrigationEn}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-agri-700">
                  <FlaskConical className="h-4 w-4" />
                  <span>{txt.fertilizer}</span>
                </div>
                <p className="text-sm text-stone-800">
                  {lang === 'ta' ? guide.fertilizerTa : guide.fertilizerEn}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-agri-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{txt.harvest}</span>
                </div>
                <p className="text-sm text-stone-800">
                  {lang === 'ta' ? guide.harvestTa : guide.harvestEn}
                </p>
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-stone-500">
              <Info className="h-3.5 w-3.5 shrink-0 text-stone-400" />
              <span>{txt.refNote}</span>
            </p>
          </CardBody>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Soil Self-Check Planner */}
        <Card>
          <CardHeader title={txt.soilTitle} subtitle={txt.soilSub} />
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor="soil-ph">
                  {txt.soilPh}
                </label>
                <input
                  id="soil-ph"
                  type="number"
                  step="0.1"
                  min="3"
                  max="10"
                  value={soilPh}
                  onChange={(e) => setSoilPh(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  className="mb-1 block text-xs font-medium text-stone-600"
                  htmlFor="soil-moisture"
                >
                  {txt.soilMoisture}
                </label>
                <select
                  id="soil-moisture"
                  value={moisture}
                  onChange={(e) => setMoisture(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="dry">{lang === 'ta' ? 'வறண்ட நிலை' : 'Dry / Cracking'}</option>
                  <option value="optimal">{lang === 'ta' ? 'சரியான ஈரப்பதம்' : 'Optimal Moisture'}</option>
                  <option value="wet">{lang === 'ta' ? 'அதிக ஈரம் / தேக்கம்' : 'Waterlogged'}</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-agri-200 bg-agri-50/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-agri-800">
                {txt.soilCheckResult}
              </p>
              <p className="text-sm text-stone-800">{phStatus}</p>
              <p className="text-xs text-stone-600">
                {moisture === 'dry'
                  ? lang === 'ta'
                    ? 'பரிந்துரை: உரமிடும் முன் லேசான பாசனம் செய்யவும்.'
                    : 'Tip: Schedule light pre-irrigation before fertilizer application.'
                  : moisture === 'wet'
                  ? lang === 'ta'
                    ? 'பரிந்துரை: வடிகால் வசதியைச் சரிபார்க்கவும்; தழைச்சத்து தெளிப்பைத் தள்ளிப் போடவும்.'
                    : 'Tip: Ensure drainage channels are clear before top-dressing nutrients.'
                  : lang === 'ta'
                  ? 'வயல் ஈரப்பதம் நிலப் பண்பாட்டிற்கு உகந்தது.'
                  : 'Field moisture condition is suitable for standard cultivation operations.'}
              </p>
            </div>
          </CardBody>
        </Card>

        {/* Disease Scanner UI Preview */}
        <Card>
          <CardHeader
            title={txt.diseaseTitle}
            subtitle={txt.diseaseSub}
            action={<Badge variant="amber">Phase 4 AI</Badge>}
          />
          <CardBody className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-agri-300 bg-agri-50/30 p-6 text-center hover:bg-agri-50/60 transition-colors">
              <Camera className="mb-2 h-7 w-7 text-agri-600" />
              <span className="text-sm font-medium text-stone-800">{txt.uploadLabel}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <Button type="button" variant="outline" size="sm" className="mt-3 pointer-events-none">
                <Bug className="h-4 w-4" />
                <span>{fileName || (lang === 'ta' ? 'படம் தேர்ந்தெடு' : 'Choose Image')}</span>
              </Button>
            </label>

            {previewUrl && (
              <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
                <img
                  src={previewUrl}
                  alt="Selected leaf preview"
                  className="h-40 w-full object-cover"
                />
                <div className="px-3 py-2 text-xs text-stone-600">{fileName}</div>
              </div>
            )}

            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {txt.comingSoonNote}
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
