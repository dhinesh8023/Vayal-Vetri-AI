import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth, getDashboardPath } from '../context/AuthContext';
import { Card, CardBody } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function Register() {
  const { t, setLang } = useLanguage();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('farmer');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Common
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Farmer fields
  const [fullName, setFullName] = useState('');
  const [district, setDistrict] = useState('');
  const [village, setVillage] = useState('');
  const [preferredCrops, setPreferredCrops] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');

  // Buyer fields
  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');
  const [cropsPurchased, setCropsPurchased] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const payload =
        role === 'farmer'
          ? {
              role: 'farmer',
              fullName,
              mobileNumber,
              email: email || undefined,
              password,
              district,
              village,
              preferredCrops,
              preferredLanguage,
            }
          : {
              role: 'buyer',
              businessName,
              contactPerson,
              mobileNumber,
              email,
              password,
              businessLocation,
              cropsPurchased,
            };

      const data = await register(payload);
      if (data.user?.preferredLanguage) {
        setLang(data.user.preferredLanguage);
      }
      setSuccess(data.message || 'Registration successful!');
      navigate(getDashboardPath(data.user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg py-6">
      <Card>
        <CardBody className="space-y-6 p-6 sm:p-8">
          <div className="space-y-1 text-center">
            <h1 className="text-2xl font-bold text-stone-900">
              {t.auth.registerTitle}
            </h1>
            <p className="text-sm text-stone-500">{t.auth.registerSubtitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setRole('farmer')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                role === 'farmer'
                  ? 'bg-white text-agri-800 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t.auth.roles.farmer}
            </button>
            <button
              type="button"
              onClick={() => setRole('buyer')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                role === 'buyer'
                  ? 'bg-white text-agri-800 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {t.auth.roles.buyer}
            </button>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-lg border border-agri-200 bg-agri-50 px-4 py-3 text-sm text-agri-800">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {role === 'farmer' ? (
              <>
                <Input
                  id="reg-fullname"
                  type="text"
                  label={t.auth.fullName}
                  placeholder="Karthikeyan S"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="reg-mobile"
                    type="tel"
                    label="Mobile Number"
                    placeholder="9876543210"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    required
                  />
                  <Input
                    id="reg-email-opt"
                    type="email"
                    label="Email (Optional)"
                    placeholder="karthik@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="reg-district"
                    type="text"
                    label={t.auth.district}
                    placeholder="Thanjavur"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    required
                  />
                  <Input
                    id="reg-village"
                    type="text"
                    label="Village"
                    placeholder="Orathanadu"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    required
                  />
                </div>
                <Input
                  id="reg-crops"
                  type="text"
                  label="Preferred Crops"
                  placeholder="Paddy, Turmeric, Banana"
                  value={preferredCrops}
                  onChange={(e) => setPreferredCrops(e.target.value)}
                  required
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-lang"
                    className="block text-sm font-medium text-stone-700"
                  >
                    Preferred Language
                  </label>
                  <select
                    id="reg-lang"
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-agri-500 focus:outline-none focus:ring-2 focus:ring-agri-500/20"
                  >
                    <option value="en">English</option>
                    <option value="ta">தமிழ் (Tamil)</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                <Input
                  id="reg-biz-name"
                  type="text"
                  label="Business / Buyer Name"
                  placeholder="Cauvery Agro Traders"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
                <Input
                  id="reg-contact-person"
                  type="text"
                  label="Contact Person"
                  placeholder="Senthil Kumar"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  required
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="reg-buyer-mobile"
                    type="tel"
                    label="Mobile Number"
                    placeholder="9876543210"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    required
                  />
                  <Input
                    id="reg-buyer-email"
                    type="email"
                    label="Email"
                    placeholder="buyer@cauveryagro.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <Input
                  id="reg-biz-location"
                  type="text"
                  label="Business Location"
                  placeholder="Erode, Tamil Nadu"
                  value={businessLocation}
                  onChange={(e) => setBusinessLocation(e.target.value)}
                  required
                />
                <Input
                  id="reg-crops-purchased"
                  type="text"
                  label="Crops Purchased"
                  placeholder="Turmeric, Paddy, Groundnut"
                  value={cropsPurchased}
                  onChange={(e) => setCropsPurchased(e.target.value)}
                  required
                />
              </>
            )}

            <Input
              id="reg-password"
              type="password"
              label={t.auth.password}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? 'Creating account...' : t.auth.registerBtn}
            </Button>
          </form>

          <p className="text-center text-sm text-stone-600">
            {t.auth.hasAccount}{' '}
            <Link
              to="/login"
              className="font-semibold text-agri-700 hover:underline"
            >
              {t.nav.login}
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
