import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, MapPin, Send, ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { StatCard } from '../components/ui/StatCard';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorBanner, EmptyState } from '../components/ui/StateViews';

const labels = {
  en: {
    browseCta: 'Browse Full Marketplace',
    availableLots: 'Available Produce Lots',
    activeListings: 'Active listings',
    districtsCovered: 'Districts Covered',
    directFarm: 'Direct farm sourcing',
    sentEnquiries: 'My Sent Enquiries',
    awaiting: 'Awaiting / responded',
    loading: 'Loading available harvest lots...',
    empty: 'No open produce listings right now.',
    cols: {
      crop: 'Crop',
      qty: 'Quantity',
      location: 'Location',
      price: 'Expected Price',
      status: 'Status',
    },
  },
  ta: {
    browseCta: 'முழு சந்தையைப் பார்க்கவும்',
    availableLots: 'கிடைக்கும் விளைபொருள் தொகுப்புகள்',
    activeListings: 'செயலில் உள்ள பட்டியல்கள்',
    districtsCovered: 'மாவட்டங்கள்',
    directFarm: 'நேரடி பண்ணை கொள்முதல்',
    sentEnquiries: 'அனுப்பிய விசாரணைகள்',
    awaiting: 'பதில் காத்திருப்பு / பெறப்பட்டது',
    loading: 'கிடைக்கும் அறுவடை தொகுப்புகள் ஏற்றப்படுகின்றன...',
    empty: 'தற்போது திறந்த பட்டியல்கள் எதுவும் இல்லை.',
    cols: {
      crop: 'பயிர்',
      qty: 'அளவு',
      location: 'இடம்',
      price: 'எதிர்பார்க்கும் விலை',
      status: 'நிலை',
    },
  },
};

export function BuyerDashboard() {
  const { t, lang } = useLanguage();
  const { token } = useAuth();
  const d = t.dashboards.buyer;
  const txt = labels[lang];

  const [listings, setListings] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [lData, eData] = await Promise.all([
        apiClient.get('/marketplace/listings', { token }),
        apiClient.get('/marketplace/enquiries', { token }),
      ]);
      setListings(lData.listings || []);
      setEnquiries(eData.enquiries || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const districtsCount = new Set(listings.map((l) => l.district)).size;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{d.title}</h1>
          <p className="text-sm text-stone-500">{d.subtitle}</p>
        </div>
        <Link to="/marketplace">
          <Button>
            <span>{txt.browseCta}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title={txt.availableLots}
          value={String(listings.length)}
          trend={txt.activeListings}
          icon={ShoppingBag}
        />
        <StatCard
          title={txt.districtsCovered}
          value={String(districtsCount)}
          trend={txt.directFarm}
          icon={MapPin}
        />
        <StatCard
          title={txt.sentEnquiries}
          value={String(enquiries.length)}
          trend={txt.awaiting}
          icon={Send}
        />
      </div>

      <Card>
        <CardHeader title={d.listingsTitle} />
        <CardBody className="p-0">
          {loading ? (
            <LoadingState message={txt.loading} compact />
          ) : listings.length === 0 ? (
            <div className="p-5">
              <EmptyState title={txt.empty} icon={ShoppingBag} />
            </div>
          ) : (
            <>
              {/* Mobile Card Stack (< sm) */}
              <div className="divide-y divide-stone-100 sm:hidden">
                {listings.slice(0, 8).map((lot) => (
                  <div key={lot.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-stone-900">
                        {lang === 'ta' ? lot.name_ta : lot.name_en}
                      </span>
                      <Badge variant={lot.is_demo ? 'amber' : 'green'}>
                        {lot.is_demo ? 'Demo' : lot.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-500">
                      {lot.quantity} {lot.unit} • {lot.village ? `${lot.village}, ` : ''}
                      {lot.district}
                    </p>
                    <p className="text-sm font-bold text-agri-700">
                      ₹{Number(lot.expected_price).toLocaleString()} / {lot.unit}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= sm) */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                    <tr>
                      <th className="px-5 py-3">{txt.cols.crop}</th>
                      <th className="px-5 py-3">{txt.cols.qty}</th>
                      <th className="px-5 py-3">{txt.cols.location}</th>
                      <th className="px-5 py-3">{txt.cols.price}</th>
                      <th className="px-5 py-3">{txt.cols.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {listings.slice(0, 8).map((lot) => (
                      <tr key={lot.id} className="hover:bg-stone-50/70">
                        <td className="px-5 py-3.5 font-medium text-stone-900">
                          {lang === 'ta' ? lot.name_ta : lot.name_en}
                        </td>
                        <td className="px-5 py-3.5 text-stone-600">
                          {lot.quantity} {lot.unit}
                        </td>
                        <td className="px-5 py-3.5 text-stone-600">
                          {lot.village ? `${lot.village}, ` : ''}
                          {lot.district}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-agri-700">
                          ₹{Number(lot.expected_price).toLocaleString()} / {lot.unit}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={lot.is_demo ? 'amber' : 'green'}>
                            {lot.is_demo ? 'Demo' : lot.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
