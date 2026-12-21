import { NavLink } from 'react-router-dom';
import {
  Home,
  Tractor,
  BarChart3,
  TrendingUp,
  Calculator,
  Bot,
  Handshake,
  ShoppingBag,
  ShieldCheck,
  LogIn,
  UserPlus,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({ isOpen, onClose }) {
  const { t, lang } = useLanguage();
  const { user } = useAuth();

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home },
    ...(user?.role === 'farmer'
      ? [{ to: '/farmer', label: t.nav.farmerDashboard, icon: Tractor }]
      : []),
    ...(user?.role === 'buyer'
      ? [{ to: '/buyer', label: t.nav.buyerDashboard, icon: ShoppingBag }]
      : []),
    ...(user?.role === 'admin'
      ? [{ to: '/admin', label: t.nav.adminDashboard, icon: ShieldCheck }]
      : []),
    {
      to: '/mandi',
      label: lang === 'ta' ? 'ஸ்மார்ட் மண்டி' : 'Smart Mandi',
      icon: BarChart3,
    },
    {
      to: '/forecast',
      label: lang === 'ta' ? 'விலை கணிப்பு' : 'Price Forecast',
      icon: TrendingUp,
    },
    {
      to: '/net-return',
      label: 'NetReturn AI',
      icon: Calculator,
    },
    {
      to: '/assistant',
      label: lang === 'ta' ? 'AI உதவியாளர்' : 'AI Assistant',
      icon: Bot,
    },
    {
      to: '/marketplace',
      label: lang === 'ta' ? 'சந்தை இடம்' : 'Marketplace',
      icon: Handshake,
    },
    ...(!user
      ? [
          { to: '/login', label: t.nav.login, icon: LogIn },
          { to: '/register', label: t.nav.register, icon: UserPlus },
        ]
      : []),
  ];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-agri-50 text-agri-800 border border-agri-200'
        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
    }`;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform border-r border-stone-200 bg-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-stone-100 px-4 lg:hidden">
          <span className="font-bold text-agri-800">{t.brand}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-4">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={linkClass}
              onClick={onClose}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
