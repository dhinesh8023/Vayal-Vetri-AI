import { Link, useNavigate } from 'react-router-dom';
import { Sprout, Menu, Globe, LogOut, UserCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

export function Header({ onMenuClick }) {
  const { t, toggleLanguage } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="shrink-0 rounded-lg p-1.5 sm:p-2 text-stone-600 hover:bg-stone-100 lg:hidden"
            aria-label="Toggle navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-agri-600 text-white shadow-sm">
              <Sprout className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-sm sm:text-base font-bold leading-tight text-stone-900">
                {t.brand}
              </span>
              <span className="hidden text-[11px] font-medium text-agri-700 sm:block">
                {t.tagline}
              </span>
            </div>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            className="px-2 sm:px-3 text-xs sm:text-sm"
          >
            <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-agri-600" />
            <span>{t.nav.language}</span>
          </Button>

          {user ? (
            <>
              <Link
                to="/profile"
                className="hidden items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 sm:inline-flex"
              >
                <UserCircle className="h-4 w-4 text-agri-600" />
                <span className="capitalize">{user.role}</span>
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 text-stone-600" />
                <span>{t.nav.logout}</span>
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline-block">
                <Button variant="ghost" size="sm">
                  {t.nav.login}
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  {t.nav.register}
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
