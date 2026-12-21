export function Badge({ children, variant = 'green', className = '' }) {
  const variants = {
    green: 'bg-agri-100 text-agri-800 border-agri-200',
    amber: 'bg-harvest-100 text-harvest-600 border-amber-200',
    neutral: 'bg-stone-100 text-stone-700 border-stone-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
