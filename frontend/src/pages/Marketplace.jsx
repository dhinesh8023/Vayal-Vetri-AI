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
import { apiClient } from '../services/apiClient';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { LoadingState, ErrorBanner, EmptyState } from '../components/ui/StateViews';

const labels = {
  en: {
    title: 'Farmer-to-Buyer Marketplace',
    subtitle: 'Direct produce listings, transparent pricing, and verified buyer enquiries.',
    createTitle: 'Create Produce Listing',
    crop: 'Crop',
    availQty: 'Available Quantity',
    unit: 'Unit',
    expPrice: 'Expected Price (₹ / unit)',
    village: 'Village',
    district: 'District',
    landmark: 'Specific Location / Landmark',
    harvestDate: 'Harvest / Availability Date',
    shareMobile: 'Share mobile number with buyers',
    publishBtn: 'Publish Listing',
    searchCrop: 'Search by crop (e.g. Tomato, Paddy)',
    filterDistrict: 'Filter by district (e.g. Dharmapuri)',
    minQty: 'Minimum quantity',
    maxPrice: 'Max price (₹/unit)',
    loading: 'Loading listings...',
    empty: 'No produce listings found.',
    farmerLabel: 'Farmer',
    qtyLabel: 'Quantity',
    priceLabel: 'Expected Price',
    availableLabel: 'Available',
    contactLabel: 'Contact',
    contactHidden: 'Contact hidden by farmer privacy setting',
    edit: 'Edit',
    del: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    sendEnquiry: 'Send Enquiry',
    report: 'Report',
    receivedEnq: 'Received Buyer Enquiries',
    sentEnq: 'My Sent Enquiries',
    noEnq: 'No enquiries yet.',
    accept: 'Accept',
    decline: 'Decline',
  },
  ta: {
    title: 'விவசாயி–வாங்குபவர் நேரடி சந்தை',
    subtitle: 'நேரடி விளைபொருள் பட்டியல்கள், வெளிப்படையான விலை மற்றும் வாங்குபவர் விசாரணைகள்.',
    createTitle: 'புதிய விளைபொருள் பட்டியல் சேர்க்க',
    crop: 'பயிர்',
    availQty: 'கிடைக்கும் அளவு',
    unit: 'அலகு',
    expPrice: 'எதிர்பார்க்கும் விலை (₹ / அலகு)',
    village: 'கிராமம்',
    district: 'மாவட்டம்',
    landmark: 'அருகிலுள்ள அடையாளம்',
    harvestDate: 'அறுவடை / கிடைக்கும் தேதி',
    shareMobile: 'கைபேசி எண்ணை வாங்குபவர்களுடன் பகிர்',
    publishBtn: 'பட்டியலை வெளியிடு',
    searchCrop: 'பயிர் தேடுக (எ.கா. Tomato, Paddy)',
    filterDistrict: 'மாவட்டம் மூலம் வடிகட்டு',
    minQty: 'குறைந்தபட்ச அளவு',
    maxPrice: 'அதிகபட்ச விலை (₹/அலகு)',
    loading: 'பட்டியல்கள் ஏற்றப்படுகின்றன...',
    empty: 'விளைபொருள் பட்டியல்கள் எதுவும் இல்லை.',
    farmerLabel: 'விவசாயி',
    qtyLabel: 'அளவு',
    priceLabel: 'எதிர்பார்க்கும் விலை',
    availableLabel: 'கிடைக்கும் தேதி',
    contactLabel: 'தொடர்பு',
    contactHidden: 'தனியுரிமை அமைப்பால் எண் மறைக்கப்பட்டுள்ளது',
    edit: 'திருத்து',
    del: 'நீக்கு',
    save: 'சேமி',
    cancel: 'ரத்து',
    sendEnquiry: 'விசாரணை அனுப்பு',
    report: 'புகார்',
    receivedEnq: 'வந்த வாங்குபவர் விசாரணைகள்',
    sentEnq: 'அனுப்பிய விசாரணைகள்',
    noEnq: 'விசாரணைகள் இன்னும் இல்லை.',
    accept: 'ஏற்றுக்கொள்',
    decline: 'நிராகரி',
  },
};

export function Marketplace() {
  const { lang } = useLanguage();
  const { user, token } = useAuth();
  const txt = labels[lang];

  const [crops, setCrops] = useState([]);
  const [listings, setListings] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [searchCrop, setSearchCrop] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [minQty, setMinQty] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [cropId, setCropId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [location, setLocation] = useState('');
  const [harvestDate, setHarvestDate] = useState('');
  const [shareContact, setShareContact] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [editQty, setEditQty] = useState('');
  const [editPrice, setEditPrice] = useState('');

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

      const [cJson, lJson] = await Promise.all([
        apiClient.get('/mandi/crops'),
        apiClient.get(`/marketplace/listings?${params.toString()}`, { token }),
      ]);

      const cList = cJson.crops || [];
      setCrops(cList);
      if (cList.length > 0 && !cropId) setCropId(String(cList[0].id));
      setListings(lJson.listings || []);

      if (token && (user?.role === 'farmer' || user?.role === 'buyer')) {
        const eJson = await apiClient.get('/marketplace/enquiries', { token });
        setEnquiries(eJson.enquiries || []);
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
      await apiClient.post(
        '/marketplace/listings',
        {
          cropId: Number(cropId),
          quantity: Number(quantity),
          unit,
          expectedPrice: Number(expectedPrice),
          village,
          district,
          location,
          harvestDate: harvestDate || null,
          shareContact,
        },
        { token }
      );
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
      await apiClient.put(
        `/marketplace/listings/${listing.id}`,
        {
          quantity: Number(editQty),
          expectedPrice: Number(editPrice),
        },
        { token }
      );
      setEditingId(null);
      setNotice('Listing updated.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteListing = async (id) => {
    try {
      await apiClient.delete(`/marketplace/listings/${id}`, { token });
      setNotice('Listing deleted.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendEnquiry = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post(
        `/marketplace/listings/${enquiryListingId}/enquiries`,
        {
          offeredPrice: offeredPrice ? Number(offeredPrice) : undefined,
          requestedQuantity: reqQty ? Number(reqQty) : undefined,
          message: enquiryMsg,
        },
        { token }
      );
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
      await apiClient.patch(`/marketplace/enquiries/${enquiryId}/status`, { status }, { token });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReport = async (listingId) => {
    const reason = window.prompt('Reason for reporting this listing:');
    if (!reason) return;
    try {
      const json = await apiClient.post(
        `/marketplace/listings/${listingId}/report`,
        { reason },
        { token }
      );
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
          <span>{txt.title}</span>
        </h1>
        <p className="text-sm text-stone-500">{txt.subtitle}</p>
      </div>

      {notice && (
        <div className="rounded-lg border border-agri-200 bg-agri-50 px-4 py-3 text-sm text-agri-800">
          {notice}
        </div>
      )}
      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {/* Farmer: Create Listing Form */}
      {user?.role === 'farmer' && (
        <Card>
          <CardHeader title={txt.createTitle} />
          <CardBody>
            <form onSubmit={handleCreateListing} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-stone-700">{txt.crop}</label>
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
                label={txt.availQty}
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-stone-700">{txt.unit}</label>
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
                label={txt.expPrice}
                type="number"
                min="1"
                step="0.01"
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                required
              />
              <Input
                label={txt.village}
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Orathanadu"
                required
              />
              <Input
                label={txt.district}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Thanjavur"
                required
              />
              <Input
                label={txt.landmark}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Near Main Road"
              />
              <Input
                label={txt.harvestDate}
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
                  {txt.shareMobile}
                </label>
              </div>
              <div className="sm:col-span-3">
                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  <span>{txt.publishBtn}</span>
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
              placeholder={txt.searchCrop}
              value={searchCrop}
              onChange={(e) => setSearchCrop(e.target.value)}
            />
            <Input
              placeholder={txt.filterDistrict}
              value={filterDistrict}
              onChange={(e) => setFilterDistrict(e.target.value)}
            />
            <Input
              type="number"
              placeholder={txt.minQty}
              value={minQty}
              onChange={(e) => setMinQty(e.target.value)}
            />
            <Input
              type="number"
              placeholder={txt.maxPrice}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </CardBody>
        </Card>
      )}

      {/* Listings Grid */}
      {loading ? (
        <LoadingState message={txt.loading} />
      ) : listings.length === 0 ? (
        <EmptyState title={txt.empty} icon={Handshake} />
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
                    {txt.farmerLabel}: {item.farmer_name || 'Verified Farmer'}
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
                    label={txt.qtyLabel}
                    type="number"
                    value={editQty}
                    onChange={(e) => setEditQty(e.target.value)}
                  />
                  <Input
                    label={txt.priceLabel}
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                  />
                  <div className="col-span-2 flex gap-2">
                    <Button size="sm" onClick={() => handleSaveEdit(item)}>
                      {txt.save}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      {txt.cancel}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-stone-50 p-3 text-sm">
                  <div>
                    <span className="text-xs text-stone-500">{txt.qtyLabel}</span>
                    <p className="font-semibold text-stone-900">
                      {item.quantity} {item.unit}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-stone-500">{txt.priceLabel}</span>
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
                      {txt.availableLabel}: {new Date(item.harvest_date).toLocaleDateString()}
                    </span>
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  {item.farmer_mobile ? (
                    <>
                      <Phone className="h-3.5 w-3.5 text-agri-600" />
                      <span>
                        {txt.contactLabel}: {item.farmer_mobile}
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-stone-400" />
                      <span>{txt.contactHidden}</span>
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
                      <span>{txt.edit}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => handleDeleteListing(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{txt.del}</span>
                    </Button>
                  </>
                )}

                {user?.role === 'buyer' && (
                  <Button size="sm" onClick={() => setEnquiryListingId(item.id)}>
                    <Send className="h-3.5 w-3.5" />
                    <span>{txt.sendEnquiry}</span>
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
                    <span>{txt.report}</span>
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
                      Submit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEnquiryListingId(null)}
                    >
                      {txt.cancel}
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
          <CardHeader title={user.role === 'farmer' ? txt.receivedEnq : txt.sentEnq} />
          <CardBody className="space-y-3">
            {enquiries.length === 0 ? (
              <EmptyState title={txt.noEnq} compact />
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
                        : `${txt.farmerLabel}: ${enq.farmer_name || ''}`}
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
                          {txt.accept}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEnquiryStatus(enq.id, 'declined')}
                        >
                          {txt.decline}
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
