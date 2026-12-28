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
  Sprout,
  CloudSun,
  PieChart,
  UserCircle,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({ isOpen, onClose }) {
  const { t } = useLanguage();
  const { user } = useAuth();

  const navGroups = [
    {
      title: t.nav.groups.workspace,
      items: [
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
        ...(user ? [{ to: '/profile', label: t.nav.profile, icon: UserCircle }] : []),
      ],
    },
    {
      title: t.nav.groups.farming,
      items: [
        { to: '/smart-farming', label: t.nav.smartFarming, icon: Sprout },
        { to: '/farmer-services', label: 'Farmer Services', icon: Tractor },
        { to: '/weather', label: t.nav.weather, icon: CloudSun },
      ],
    },
    {
      title: t.nav.groups.intelligence,
      items: [
        { to: '/mandi', label: t.nav.smartMandi, icon: BarChart3 },
        { to: '/forecast', label: t.nav.forecast, icon: TrendingUp },
        { to: '/net-return', label: t.nav.netReturn, icon: Calculator },
        { to: '/analytics', label: t.nav.analytics, icon: PieChart },
      ],
    },
    {
      title: t.nav.groups.trade,
      items: [
        { to: '/marketplace', label: t.nav.marketplace, icon: Handshake },
        { to: '/assistant', label: t.nav.assistant, icon: Bot },
      ],
    },
    ...(!user
      ? [
          {
            title: t.nav.groups.account,
            items: [
              { to: '/login', label: t.nav.login, icon: LogIn },
              { to: '/register', label: t.nav.register, icon: UserPlus },
            ],
          },
        ]
      : []),
  ];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-agri-50 text-agri-800 border border-agri-200 shadow-xs'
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
        className={`fixed inset-y-0 left-0 z-50 w-64 transform overflow-y-auto border-r border-stone-200 bg-white transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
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

        <nav className="space-y-5 p-4 pb-20 lg:pb-6">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon }) => (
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
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
