import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth, getDashboardPath } from '../context/AuthContext';
import { Card, CardBody } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function Login() {
  const { t, setLang } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await login(identifier, password);
      if (data.user?.preferredLanguage) {
        setLang(data.user.preferredLanguage);
      }
      navigate(getDashboardPath(data.user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card>
        <CardBody className="space-y-6 p-6 sm:p-8">
          <div className="space-y-1 text-center">
            <h1 className="text-2xl font-bold text-stone-900">
              {t.auth.loginTitle}
            </h1>
            <p className="text-sm text-stone-500">{t.auth.loginSubtitle}</p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="login-identifier"
              type="text"
              label={t.auth.email}
              placeholder="9876543210 or farmer@vayalvetri.in"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <Input
              id="login-password"
              type="password"
              label={t.auth.password}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? 'Signing in...' : t.auth.signInBtn}
            </Button>
          </form>

          <p className="text-center text-sm text-stone-600">
            {t.auth.noAccount}{' '}
            <Link
              to="/register"
              className="font-semibold text-agri-700 hover:underline"
            >
              {t.nav.register}
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
