import { Card } from './Card';

export function StatCard({ title, value, trend, icon: Icon }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-stone-900">{value}</p>
          {trend && (
            <p className="mt-1 text-xs font-medium text-agri-700">{trend}</p>
          )}
        </div>
        {Icon && (
          <div className="rounded-lg bg-agri-50 p-2.5 text-agri-600">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
