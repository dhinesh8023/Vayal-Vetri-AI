import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { UserCircle, MapPin, Phone, Mail, Globe, Sprout, Bell, ShieldCheck } from 'lucide-react';
import { useAuth, getDashboardPath } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorBanner } from '../components/ui/StateViews';

const labels = {
  en: {
    title: 'Farmer & Account Profile',
    subtitle: 'Your verified account details, preferred language, and tracked farm items.',
    loading: 'Loading profile details...',
    accountInfo: 'Account Details',
    role: 'Account Role',
    mobile: 'Mobile Number',
    email: 'Email Address',
    location: 'Village & District',
    languagePref: 'Interface Language',
    savedCrops: 'Tracked Crops',
    alertsCount: 'Configured Price Alerts',
    openDashboard: 'Go to Dashboard',
    roadmapNote:
      'Profile editing, farm boundary registration, and soil record uploads are scheduled for Backend Phase 2 & Smart Farming Phase 4.',
  },
  ta: {
    title: 'விவசாயி & கணக்கு சுயவிவரம்',
    subtitle: 'உங்கள் கணக்கு விவரங்கள், விருப்ப மொழி மற்றும் கண்காணிப்பு பயிர்கள்.',
    loading: 'சுயவிவரம் ஏற்றப்படுகிறது...',
    accountInfo: 'கணக்கு விவரங்கள்',
    role: 'கணக்கு வகை',
    mobile: 'கைபேசி எண்',
    email: 'மின்னஞ்சல்',
    location: 'கிராமம் & மாவட்டம்',
    languagePref: 'தள மொழி',
    savedCrops: 'கண்காணிக்கப்படும் பயிர்கள்',
    alertsCount: 'விலை எச்சரிக்கைகள்',
    openDashboard: 'பலகைக்குச் செல்லவும்',
    roadmapNote:
      'சுயவிவர மாற்றம், நிலப் பதிவு மற்றும் மண் பரிசோதனை பதிவேற்றம் ஆகியவை கட்டம் 2 மற்றும் கட்டம் 4-ல் இணைக்கப்படும்.',
  },
};

export function Profile() {
  const { user, token } = useAuth();
  const { lang, setLang } = useLanguage();
  const txt = labels[lang];

  const [farmerData, setFarmerData] = useState(null);
  const [loading, setLoading] = useState(user?.role === 'farmer');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'farmer') {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiClient
      .get('/farmer/dashboard', { token })
      .then((res) => setFarmerData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user, token]);

  if (loading) {
    return <LoadingState message={txt.loading} />;
  }

  const profile = farmerData?.profile;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <UserCircle className="h-6 w-6 text-agri-600" />
            <span>{txt.title}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">{txt.subtitle}</p>
        </div>
        {user && (
          <Link to={getDashboardPath(user.role)}>
            <Button variant="outline" size="sm">
              {txt.openDashboard}
            </Button>
          </Link>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={txt.accountInfo} />
          <CardBody className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-agri-100 text-agri-700 font-bold text-lg">
                {(profile?.full_name || user?.role || 'V').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <p className="text-lg font-bold text-stone-900">
                  {profile?.full_name || user?.email || user?.mobileNumber}
                </p>
                <Badge variant="green" className="capitalize">
                  <ShieldCheck className="mr-1 h-3 w-3 inline" />
                  {user?.role}
                </Badge>
              </div>
            </div>

            <div className="divide-y divide-stone-100 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-stone-500">
                  <Phone className="h-4 w-4 text-agri-600" />
                  {txt.mobile}
                </span>
                <span className="font-medium text-stone-900">{user?.mobileNumber || '—'}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-stone-500">
                  <Mail className="h-4 w-4 text-agri-600" />
                  {txt.email}
                </span>
                <span className="font-medium text-stone-900">{user?.email || '—'}</span>
              </div>
              {profile && (
                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-stone-500">
                    <MapPin className="h-4 w-4 text-agri-600" />
                    {txt.location}
                  </span>
                  <span className="font-medium text-stone-900">
                    {profile.village || '—'}, {profile.district || '—'}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-stone-500">
                  <Globe className="h-4 w-4 text-agri-600" />
                  {txt.languagePref}
                </span>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={lang === 'en' ? 'primary' : 'outline'}
                    onClick={() => setLang('en')}
                  >
                    English
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={lang === 'ta' ? 'primary' : 'outline'}
                    onClick={() => setLang('ta')}
                  >
                    தமிழ்
                  </Button>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6">
          {farmerData && (
            <Card>
              <CardHeader title={txt.savedCrops} />
              <CardBody className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <Sprout className="h-4 w-4 text-agri-600" />
                      <span>{txt.savedCrops}</span>
                    </div>
                    <p className="mt-1 text-2xl font-bold text-stone-900">
                      {farmerData.savedCrops?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <Bell className="h-4 w-4 text-agri-600" />
                      <span>{txt.alertsCount}</span>
                    </div>
                    <p className="mt-1 text-2xl font-bold text-stone-900">
                      {farmerData.priceAlerts?.length ?? 0}
                    </p>
                  </div>
                </div>
                {farmerData.savedCrops?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {farmerData.savedCrops.map((crop) => (
                      <Badge key={crop.id} variant="green">
                        {lang === 'ta' ? crop.name_ta : crop.name_en}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          <Card className="border-amber-200 bg-amber-50/70 p-5 text-xs text-amber-900">
            {txt.roadmapNote}
          </Card>
        </div>
      </div>
    </div>
  );
}
