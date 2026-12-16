import { Lightbulb } from 'lucide-react';
import { Card } from '../../shared/components/Card';
import { FINANCE_REASONS, type ReasonPage } from '../../data/financeReasons';

/** "Why we suggest this": the basis for a Finance page's defaults and suggestions (data/financeReasons.ts). */
export const WhyCard = ({ page, className = 'mt-5' }: { page: ReasonPage; className?: string }) => {
  const { reasons, sources } = FINANCE_REASONS[page];
  return (
    <Card title="Why we suggest this" icon={<Lightbulb />} tone="amber" subtitle="The basis for the numbers on this page." className={className}>
      <details className="group" data-testid={`why-${page}`}>
        <summary className="cursor-pointer text-sm font-semibold text-brand-700 dark:text-brand-300">
          Show the reasons ({reasons.length})
        </summary>
        <dl className="mt-3 space-y-3 text-sm">
          {reasons.map((reason) => (
            <div key={reason.claim}>
              <dt className="font-semibold text-slate-900">{reason.claim}</dt>
              <dd className="mt-0.5 text-slate-600">{reason.basis}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-slate-500">Sources: {sources}</p>
      </details>
    </Card>
  );
};
