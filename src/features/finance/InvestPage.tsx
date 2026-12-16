import { useUrlTab } from '../../shared/hooks/useUrlState';
import { PageHeader } from '../../shared/components/PageHeader';
import { Tabs } from '../../shared/components/Tabs';
import type { ReasonPage } from '../../data/financeReasons';
import { FinanceDisclaimer } from './FinanceDisclaimer';
import { WhyCard } from './WhyCard';
import { InvestHoldingsTab } from './invest/InvestHoldingsTab';
import { InvestAppsTab } from './invest/InvestAppsTab';
import { InvestHistoryTab } from './invest/InvestHistoryTab';
import { InvestInstrumentsTab } from './invest/InvestInstrumentsTab';
import { InvestPlanTab } from './invest/InvestPlanTab';
import { InvestStartTab } from './invest/InvestStartTab';

type InvestTab = 'plan' | 'holdings' | 'history' | 'instruments' | 'apps' | 'start';

const TABS: { value: InvestTab; label: string }[] = [
  { value: 'plan', label: 'My plan' },
  { value: 'holdings', label: 'My investments' },
  { value: 'history', label: 'Past 10 years' },
  { value: 'instruments', label: 'Instruments' },
  { value: 'apps', label: 'Apps' },
  { value: 'start', label: 'How to start' },
];

const TAB_REASONS: Record<InvestTab, ReasonPage> = {
  plan: 'investPlan',
  holdings: 'holdings',
  history: 'history',
  instruments: 'instruments',
  apps: 'apps',
  start: 'start',
};

export const InvestPage = () => {
  const [tab, setTab] = useUrlTab<InvestTab>('tab', TABS, 'plan');
  return (
    <>
      <PageHeader
        title="Invest"
        description="Split a sum (e.g. Rp 50 juta) over money market funds, bonds, gold and stocks; see three scenarios for the next 10 years, track what you bought, see what happened in the last 10 years, and how to start."
      />
      <FinanceDisclaimer />
      <div className="mb-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>
      <WhyCard key={tab} page={TAB_REASONS[tab]} className="mb-4" />
      {tab === 'plan' && <InvestPlanTab />}
      {tab === 'holdings' && <InvestHoldingsTab />}
      {tab === 'history' && <InvestHistoryTab />}
      {tab === 'instruments' && <InvestInstrumentsTab />}
      {tab === 'apps' && <InvestAppsTab />}
      {tab === 'start' && <InvestStartTab />}
    </>
  );
};
