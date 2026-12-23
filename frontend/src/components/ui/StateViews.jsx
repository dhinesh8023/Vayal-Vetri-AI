import { RefreshCw, AlertCircle, Inbox } from 'lucide-react';
import { Card } from './Card';
import { Button } from './Button';

export function LoadingState({ message = 'Loading...', compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 text-sm text-stone-500 ${
        compact ? 'py-6' : 'min-h-[32vh] py-10'
      }`}
      role="status"
      aria-live="polite"
    >
      <RefreshCw className="h-5 w-5 animate-spin text-agri-600" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorBanner({ title, message, onRetry, retryLabel = 'Retry' }) {
  return (
    <Card className="border-red-200 bg-red-50/80 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            {title && <p className="text-sm font-semibold text-red-800">{title}</p>}
            <p className="text-sm text-red-700">{message}</p>
          </div>
        </div>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{retryLabel}</span>
          </Button>
        )}
      </div>
    </Card>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50/60 px-6 py-8 text-center">
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-500">
        <Icon className="h-5 w-5" />
      </div>
      {title && <p className="text-sm font-semibold text-stone-800">{title}</p>}
      {description && <p className="mt-1 max-w-md text-xs text-stone-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
