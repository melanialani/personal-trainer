import { Building2, Smartphone } from 'lucide-react';
import { APP_GUIDES } from '../../../data/investGuides';
import { INVEST_APPS } from '../../../data/investing';
import { Badge } from '../../../shared/components/Badge';
import { Card } from '../../../shared/components/Card';
import { CareGuideCard } from '../../medicine/CareGuideCard';

const ROWS: { label: string; key: 'company' | 'license' | 'banks' | 'fees' | 'minimum' | 'goodFor' | 'watchOut' }[] = [
  { label: 'Company', key: 'company' },
  { label: 'License', key: 'license' },
  { label: 'Where the money sits', key: 'banks' },
  { label: 'Fees', key: 'fees' },
  { label: 'Minimum', key: 'minimum' },
  { label: 'Good for', key: 'goodFor' },
  { label: 'Watch out', key: 'watchOut' },
];

/** The apps side by side: license, products, where the money sits, fees, who each suits. */
export const InvestAppsTab = () => (
  <div className="space-y-5">
    {APP_GUIDES.map((guide) => (
      <CareGuideCard key={guide.id} guide={guide} />
    ))}
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {INVEST_APPS.map((app) => (
        <Card key={app.id} title={app.name} icon={<Smartphone />} tone="indigo" subtitle={app.company}>
          <div className="mb-3 flex flex-wrap gap-1.5" aria-label={`${app.name} products`}>
            {app.products.map((product) => (
              <Badge key={product} tone="brand">
                {product}
              </Badge>
            ))}
          </div>
          <dl className="divide-y divide-slate-100 text-sm">
            {ROWS.filter((row) => row.key !== 'company').map((row) => (
              <div key={row.key} className="grid grid-cols-1 gap-0.5 py-2 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-3">
                <dt className="flex items-start gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {row.key === 'banks' && <Building2 size={13} className="mt-0.5 shrink-0" aria-hidden="true" />}
                  {row.label}
                </dt>
                <dd className="text-slate-700">{app[row.key]}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
    </div>
  </div>
);
