export function Input({ label, id, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-stone-700"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-agri-500 focus:outline-none focus:ring-2 focus:ring-agri-500/20 ${className}`}
        {...props}
      />
    </div>
  );
}
