import { INSTRUMENT_GUIDES } from '../../../data/investGuides';
import { CareGuideCard } from '../../medicine/CareGuideCard';

/** What each instrument is, how it differs, and the return assumptions behind the planner. */
export const InvestInstrumentsTab = () => (
  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
    {INSTRUMENT_GUIDES.map((guide, index) => (
      <div key={guide.id} className={index === 0 ? 'xl:col-span-2' : ''}>
        <CareGuideCard guide={guide} />
      </div>
    ))}
  </div>
);
