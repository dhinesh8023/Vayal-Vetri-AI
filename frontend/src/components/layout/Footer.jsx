import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-stone-200 bg-white py-5 text-xs text-stone-500">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
        <p>{t.footer.rights}</p>
        <div className="flex flex-wrap items-center justify-center gap-4 font-medium text-stone-600">
          <Link to="/smart-farming" className="hover:text-agri-700">
            {t.nav.smartFarming}
          </Link>
          <Link to="/mandi" className="hover:text-agri-700">
            {t.nav.smartMandi}
          </Link>
          <Link to="/weather" className="hover:text-agri-700">
            {t.nav.weather}
          </Link>
          <Link to="/marketplace" className="hover:text-agri-700">
            {t.nav.marketplace}
          </Link>
        </div>
        <p className="text-agri-700 font-medium">{t.footer.builtFor}</p>
      </div>
    </footer>
  );
}
