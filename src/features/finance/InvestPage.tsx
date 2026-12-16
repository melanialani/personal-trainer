import { useUrlTab } from '../../shared/hooks/useUrlState';
import { PageHeader } from '../../shared/components/PageHeader';
import { Tabs } from '../../shared/components/Tabs';
import { FinanceDisclaimer } from './FinanceDisclaimer';
import { InvestAppsTab } from './invest/InvestAppsTab';
import { InvestHistoryTab } from './invest/InvestHistoryTab';
import { InvestInstrumentsTab } from './invest/InvestInstrumentsTab';
import { InvestPlanTab } from './invest/InvestPlanTab';
import { InvestStartTab } from './invest/InvestStartTab';

type InvestTab = 'plan' | 'history' | 'instruments' | 'apps' | 'start';

const TABS: { value: InvestTab; label: string }[] = [
  { value: 'plan', label: 'My plan' },
  { value: 'history', label: 'Past 10 years' },
  { value: 'instruments', label: 'Instruments' },
  { value: 'apps', label: 'Apps' },
  { value: 'start', label: 'How to start' },
];

export const InvestPage = () => {
  const [tab, setTab] = useUrlTab<InvestTab>('tab', TABS, 'plan');
  return (
    <>
      <PageHeader
        title="Invest"
        description="Split a sum (e.g. Rp 50 juta) over money market funds, bonds, gold and stocks; see three scenarios for the next 10 years, what happened in the last 10, and how to start."
      />
      <FinanceDisclaimer />
      <div className="mb-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>
      {tab === 'plan' && <InvestPlanTab />}
      {tab === 'history' && <InvestHistoryTab />}
      {tab === 'instruments' && <InvestInstrumentsTab />}
      {tab === 'apps' && <InvestAppsTab />}
      {tab === 'start' && <InvestStartTab />}
    </>
  );
};
