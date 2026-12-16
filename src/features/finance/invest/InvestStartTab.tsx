import { START_GUIDES } from '../../../data/investGuides';
import { CareGuideCard } from '../../medicine/CareGuideCard';

/** Step by step: opening a mutual fund, stock, retail bond and gold account. */
export const InvestStartTab = () => (
  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
    {START_GUIDES.map((guide) => (
      <CareGuideCard key={guide.id} guide={guide} />
    ))}
  </div>
);
