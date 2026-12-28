import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { BarChart3, Calculator, CloudSun, Bot, Handshake } from 'lucide-react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { FloatingAssistant } from '../FloatingAssistant';
import { useLanguage } from '../../context/LanguageContext';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t } = useLanguage();

  const mobileTabs = [
    { to: '/mandi', label: t.nav.smartMandi, icon: BarChart3 },
    { to: '/net-return', label: 'NetReturn', icon: Calculator },
    { to: '/weather', label: t.nav.weather, icon: CloudSun },
    { to: '/marketplace', label: t.nav.marketplace, icon: Handshake },
    { to: '/assistant', label: t.nav.assistant, icon: Bot },
  ];

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-stone-50 pb-16 lg:pb-0">
      <Header onMenuClick={() => setSidebarOpen(true)} />
      <div className="flex flex-1">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
      <Footer />

      {/* Mobile Bottom Quick Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-stone-200 bg-white/95 backdrop-blur lg:hidden"
      >
        {mobileTabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                isActive ? 'text-agri-700' : 'text-stone-500 hover:text-stone-900'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            <span className="truncate max-w-[64px]">{label}</span>
          </NavLink>
        ))}
      </nav>
      <FloatingAssistant />
    </div>
  );
}
