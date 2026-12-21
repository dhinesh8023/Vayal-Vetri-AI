import { useState, useEffect, useCallback } from 'react';
import {
  Handshake,
  Plus,
  Trash2,
  Edit3,
  Send,
  Flag,
  Phone,
  Lock,
  MapPin,
  Calendar,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function Marketplace() {
  const { lang } = useLanguage();
  const { user, token } = useAuth();

  const [crops, setCrops] = useState([]);
  const [listings, setListings] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Buyer search/filter
  const [searchCrop, setSearchCrop] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [minQty, setMinQty] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Farmer create form
  const [cropId, setCropId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [location, setLocation] = useState('');
  const [harvestDate, setHarvestDate] = useState('');
  const [shareContact, setShareContact] = useState(true);

  // Farmer inline edit
  const [editingId, setEditingId] = useState(null);
  const [editQty, setEditQty] = useState('');
  const [editPrice, setEditPrice] = useState('');

  // Buyer enquiry modal/inline form
  const [enquiryListingId, setEnquiryListingId] = useState(null);
  const [enquiryMsg, setEnquiryMsg] = useState('');
  const [offeredPrice, setOfferedPrice] = useState('');
  const [reqQty, setReqQty] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (user?.role === 'farmer') params.set('mineOnly', 'true');
      if (searchCrop) params.set('crop', searchCrop);
      if (filterDistrict) params.set('district', filterDistrict);
      if (minQty) params.set('minQty', minQty);
      if (maxPrice) params.set('maxPrice', maxPrice);

      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [cRes, lRes] = await Promise.all([
        fetch(`${API_URL}/mandi/crops`),
        fetch(`${API_URL}/marketplace/listings?${params.toString()}`, { headers }),
      ]);

      const cJson = await cRes.json();
      const lJson = await lRes.json();
      if (!lRes.ok) throw new Error(lJson.error || 'Failed to load listings.');

      const cList = cJson.crops || [];
      setCrops(cList);
      if (cList.length > 0 && !cropId) setCropId(String(cList[0].id));
      setListings(lJson.listings || []);

      if (token && (user?.role === 'farmer' || user?.role === 'buyer')) {
        const eRes = await fetch(`${API_URL}/marketplace/enquiries`, { headers });
        if (eRes.ok) {
          const eJson = await eRes.json();
          setEnquiries(eJson.enquiries || []);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.role, token, searchCrop, filterDistrict, minQty, maxPrice, cropId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateListing = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/marketplace/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cropId: Number(cropId),
          quantity: Number(quantity),
          unit,
          expectedPrice: Number(expectedPrice),
          village,
          district,
          location,
          harvestDate: harvestDate || null,
          shareContact,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create listing');
      setNotice('Produce listing published!');
      setQuantity('');
      setExpectedPrice('');
      setLocation('');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveEdit = async (listing) => {
    try {
      const res = await fetch(`${API_URL}/marketplace/listings/${listing.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          quantity: Number(editQty),
          expectedPrice: Number(editPrice),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update listing');
      setEditingId(null);
      setNotice('Listing updated.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteListing = async (id) => {
    try {
      const res = await fetch(`${API_URL}/marketplace/listings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'Failed to delete listing');
      }
      setNotice('Listing deleted.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendEnquiry = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(
        `${API_URL}/marketplace/listings/${enquiryListingId}/enquiries`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            offeredPrice: offeredPrice ? Number(offeredPrice) : undefined,
            requestedQuantity: reqQty ? Number(reqQty) : undefined,
            message: enquiryMsg,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to send enquiry');
      setEnquiryListingId(null);
      setEnquiryMsg('');
      setOfferedPrice('');
      setReqQty('');
      setNotice('Enquiry sent to farmer!');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEnquiryStatus = async (enquiryId, status) => {
    try {
      const res = await fetch(`${API_URL}/marketplace/enquiries/${enquiryId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update enquiry status');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReport = async (listingId) => {
    const reason = window.prompt('Reason for reporting this listing:');
    if (!reason) return;
    try {
      const res = await fetch(`${API_URL}/marketplace/listings/${listingId}/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to report listing');
      setNotice(json.message);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
          <Handshake className="h-6 w-6 text-agri-600" />
          <span>Farmer-to-Buyer Marketplace</span>
        </h1>
        <p className="text-sm text-stone-500">
          Direct produce listings, transparent pricing, and verified buyer enquiries.
        </p>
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

      {/* Farmer: Create Listing Form */}
      {user?.role === 'farmer' && (
        <Card>
          <CardHeader title="Create Produce Listing" />
          <CardBody>
            <form onSubmit={handleCreateListing} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-stone-700">Crop</label>
                <select
                  value={cropId}
                  onChange={(e) => setCropId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  required
                >
                  {crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ta' ? c.name_ta : c.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Available Quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-stone-700">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                  <option value="ton">ton</option>
                </select>
              </div>
              <Input
                label="Expected Price (₹ / unit)"
                type="number"
                min="1"
                step="0.01"
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                required
              />
              <Input
                label="Village"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Orathanadu"
                required
              />
              <Input
                label="District"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Thanjavur"
                required
              />
              <Input
                label="Specific Location / Landmark"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Near Main Road"
              />
              <Input
                label="Harvest / Availability Date"
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
              />
              <div className="flex items-center gap-2 pt-6">
                <input
                  id="share-contact"
                  type="checkbox"
                  checked={shareContact}
                  onChange={(e) => setShareContact(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-agri-600"
                />
                <label htmlFor="share-contact" className="text-sm text-stone-700">
                  Share mobile number with buyers
                </label>
              </div>
              <div className="sm:col-span-3">
                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  <span>Publish Listing</span>
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* Buyer / Public Filters */}
      {user?.role !== 'farmer' && (
        <Card>
          <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              placeholder="Search by crop (e.g. Tomato, Paddy)"
              value={searchCrop}
              onChange={(e) => setSearchCrop(e.target.value)}
            />
            <Input
              placeholder="Filter by district (e.g. Dharmapuri)"
              value={filterDistrict}
              onChange={(e) => setFilterDistrict(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Minimum quantity"
              value={minQty}
              onChange={(e) => setMinQty(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Max price (₹/unit)"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </CardBody>
        </Card>
      )}

      {/* Listings Grid */}
      {loading ? (
        <p className="py-8 text-center text-sm text-stone-500">Loading listings...</p>
      ) : listings.length === 0 ? (
        <Card className="p-8 text-center text-sm text-stone-500">
          No produce listings found.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {listings.map((item) => (
            <Card key={item.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-stone-900">
                    {lang === 'ta' ? item.name_ta : item.name_en}
                  </h3>
                  <p className="text-xs text-stone-500">
                    Farmer: {item.farmer_name || 'Verified Farmer'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.is_demo && <Badge variant="amber">Demo</Badge>}
                  <Badge variant="green">{item.status}</Badge>
                </div>
              </div>

              {editingId === item.id ? (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Quantity"
                    type="number"
                    value={editQty}
                    onChange={(e) => setEditQty(e.target.value)}
                  />
                  <Input
                    label="Expected Price"
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                  />
                  <div className="col-span-2 flex gap-2">
                    <Button size="sm" onClick={() => handleSaveEdit(item)}>
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-stone-50 p-3 text-sm">
                  <div>
                    <span className="text-xs text-stone-500">Quantity</span>
                    <p className="font-semibold text-stone-900">
                      {item.quantity} {item.unit}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-stone-500">Expected Price</span>
                    <p className="font-bold text-agri-700">
                      ₹{Number(item.expected_price).toLocaleString()} / {item.unit}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-1 text-xs text-stone-600">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-agri-600" />
                  <span>
                    {item.village ? `${item.village}, ` : ''}
                    {item.district}
                    {item.location ? ` (${item.location})` : ''}
                  </span>
                </p>
                {item.harvest_date && (
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-agri-600" />
                    <span>
                      Available: {new Date(item.harvest_date).toLocaleDateString()}
                    </span>
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  {item.farmer_mobile ? (
                    <>
                      <Phone className="h-3.5 w-3.5 text-agri-600" />
                      <span>Contact: {item.farmer_mobile}</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-stone-400" />
                      <span>Contact hidden by farmer privacy setting</span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
                {user?.role === 'farmer' && item.farmer_id === user.id && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditQty(item.quantity);
                        setEditPrice(item.expected_price);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => handleDeleteListing(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  </>
                )}

                {user?.role === 'buyer' && (
                  <Button
                    size="sm"
                    onClick={() => setEnquiryListingId(item.id)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Enquiry</span>
                  </Button>
                )}

                {user && item.farmer_id !== user.id && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-amber-700"
                    onClick={() => handleReport(item.id)}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </Button>
                )}
              </div>

              {enquiryListingId === item.id && (
                <form
                  onSubmit={handleSendEnquiry}
                  className="mt-2 space-y-2 rounded-lg border border-agri-200 bg-agri-50/50 p-3"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      placeholder="Offered Price (₹)"
                      value={offeredPrice}
                      onChange={(e) => setOfferedPrice(e.target.value)}
                    />
                    <Input
                      type="number"
                      placeholder="Qty Needed"
                      value={reqQty}
                      onChange={(e) => setReqQty(e.target.value)}
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    placeholder="Message to farmer..."
                    value={enquiryMsg}
                    onChange={(e) => setEnquiryMsg(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 p-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm">
                      Submit Enquiry
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEnquiryListingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Enquiries Section (Farmer or Buyer) */}
      {(user?.role === 'farmer' || user?.role === 'buyer') && (
        <Card>
          <CardHeader
            title={
              user.role === 'farmer' ? 'Received Buyer Enquiries' : 'My Sent Enquiries'
            }
          />
          <CardBody className="space-y-3">
            {enquiries.length === 0 ? (
              <p className="text-sm text-stone-500">No enquiries yet.</p>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 last:border-0 last:pb-0 text-sm"
                >
                  <div>
                    <p className="font-semibold text-stone-900">
                      {lang === 'ta' ? enq.name_ta : enq.name_en} —{' '}
                      {user.role === 'farmer'
                        ? `${enq.business_name || 'Buyer'} (${enq.contact_person || ''})`
                        : `Farmer: ${enq.farmer_name || ''}`}
                    </p>
                    <p className="text-stone-600">{enq.message}</p>
                    {(enq.offered_price || enq.requested_quantity) && (
                      <p className="text-xs text-stone-500">
                        {enq.offered_price ? `Offer: ₹${enq.offered_price}/${enq.unit} ` : ''}
                        {enq.requested_quantity ? `• Qty: ${enq.requested_quantity} ${enq.unit}` : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        enq.status === 'accepted'
                          ? 'green'
                          : enq.status === 'declined'
                          ? 'amber'
                          : 'neutral'
                      }
                    >
                      {enq.status}
                    </Badge>
                    {user.role === 'farmer' && enq.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEnquiryStatus(enq.id, 'accepted')}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEnquiryStatus(enq.id, 'declined')}
                        >
                          Decline
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
