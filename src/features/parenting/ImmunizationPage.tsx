import { Tabs } from '../../shared/components/Tabs';
import { useUrlTab } from '../../shared/hooks/useUrlState';
import { MedicalDisclaimer, ParentingHeader } from './ParentingHeader';
import { SupplementsTab } from './SupplementsTab';
import { useChildren } from './useChildren';
import { VaccinesTab } from './VaccinesTab';

type ImmunizationTab = 'vaccines' | 'supplements';

const IMMUNIZATION_TABS: { value: ImmunizationTab }[] = [{ value: 'vaccines' }, { value: 'supplements' }];

export const ImmunizationPage = () => {
  const { activeChild } = useChildren();
  const [tab, setTab] = useUrlTab<ImmunizationTab>('tab', IMMUNIZATION_TABS, 'vaccines');

  return (
    <div>
      <ParentingHeader
        title="Vaccines & Routine Meds"
        description="Full immunization schedule 0–18 years (IDAI 2024), vitamin A, deworming, iron and routine checks."
      />
      <div className="mb-4">
        <Tabs
          tabs={[
            { value: 'vaccines', label: 'Vaccines' },
            { value: 'supplements', label: 'Vitamins & meds' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === 'vaccines' ? <VaccinesTab child={activeChild} /> : <SupplementsTab child={activeChild} />}
      <div className="mt-6">
        <MedicalDisclaimer />
      </div>
    </div>
  );
};
