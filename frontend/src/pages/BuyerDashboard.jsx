import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, MapPin, Send, ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/ui/StatCard';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function BuyerDashboard() {
  const { t, lang } = useLanguage();
  const { token } = useAuth();
  const d = t.dashboards.buyer;

  const [listings, setListings] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    Promise.all([
      fetch(`${API_URL}/marketplace/listings`, { headers }).then((r) => r.json()),
      fetch(`${API_URL}/marketplace/enquiries`, { headers }).then((r) => r.json()),
    ])
      .then(([lData, eData]) => {
        setListings(lData.listings || []);
        setEnquiries(eData.enquiries || []);
      })
      .finally(() => setLoading(false));
  }, [token]);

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
            <span>Browse Full Marketplace</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Available Produce Lots"
          value={String(listings.length)}
          trend="Active listings"
          icon={ShoppingBag}
        />
        <StatCard
          title="Districts Covered"
          value={String(districtsCount)}
          trend="Direct farm sourcing"
          icon={MapPin}
        />
        <StatCard
          title="My Sent Enquiries"
          value={String(enquiries.length)}
          trend="Awaiting / responded"
          icon={Send}
        />
      </div>

      <Card>
        <CardHeader title={d.listingsTitle} />
        <CardBody className="overflow-x-auto p-0">
          {loading ? (
            <p className="p-5 text-sm text-stone-500">Loading available lots...</p>
          ) : listings.length === 0 ? (
            <p className="p-5 text-sm text-stone-500">No open produce listings right now.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-5 py-3">Crop</th>
                  <th className="px-5 py-3">Quantity</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Expected Price</th>
                  <th className="px-5 py-3">Status</th>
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
          )}
        </CardBody>
      </Card>
    </div>
  );
}
