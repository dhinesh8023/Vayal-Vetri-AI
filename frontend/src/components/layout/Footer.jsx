import { useLanguage } from '../../context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-stone-200 bg-white py-5 text-center text-xs text-stone-500">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
        <p>{t.footer.rights}</p>
        <p className="text-agri-700 font-medium">{t.footer.builtFor}</p>
      </div>
    </footer>
  );
}
