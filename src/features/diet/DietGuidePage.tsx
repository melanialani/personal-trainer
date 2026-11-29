import { BookOpen, ShieldAlert } from 'lucide-react';
import { useMemo } from 'react';
import { useUrlModal, useUrlParam } from '../../shared/hooks/useUrlState';
import { DIET_GUIDES, DIET_TOPICS } from '../../data/dietGuides';
import { MEDICINES, type Medicine } from '../../data/medicines';
import { pluralize } from '../../lib/format';
import { ANY, filterGuides } from '../../lib/medicines';
import { Card } from '../../shared/components/Card';
import { Chip } from '../../shared/components/Chip';
import { EmptyState } from '../../shared/components/EmptyState';
import { SearchInput } from '../../shared/components/FormFields';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { ResultSummary } from '../../shared/components/ResultSummary';
import { CareGuideCard } from '../medicine/CareGuideCard';
import { MedicineDetailModal } from '../medicine/MedicineDetailModal';

export const DietGuidePage = () => {
  const [query, setQuery] = useUrlParam('q');
  const [topicId, setTopicId] = useUrlParam('topic', ANY);
  const detail = useUrlModal('med');
  const selected = MEDICINES.find((medicine) => medicine.id === detail.value) ?? null;
  const setSelected = (medicine: Medicine) => detail.open(medicine.id);

  const guides = useMemo(() => {
    const topic = DIET_TOPICS.find((t) => t.id === topicId);
    const inTopic = topic ? DIET_GUIDES.filter((guide) => topic.guideIds.includes(guide.id)) : DIET_GUIDES;
    return filterGuides(inTopic, ANY, query);
  }, [topicId, query]);

  const clearAll = () => {
    setQuery('');
    setTopicId(ANY);
  };

  return (
    <>
      <PageHeader
        title="Diet guide"
        description="How weight loss really works: water vs fat, plateaus, intermittent fasting, drinks, fiber, protein and slimming herbs."
      />

      <Notice icon={<ShieldAlert size={16} />} className="mb-4">
        General information, not medical advice. Ask a doctor first if you are pregnant, breastfeeding, have a chronic illness or take daily
        medicine.
      </Notice>

      <SearchInput
        className="mb-3"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search (e.g. OMAD, plateau, psyllium, jeruk pahit, haid)"
        aria-label="Search diet guides"
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        <Chip isActive={topicId === ANY} onClick={() => setTopicId(ANY)}>
          All topics
        </Chip>
        {DIET_TOPICS.map((topic) => (
          <Chip key={topic.id} isActive={topicId === topic.id} onClick={() => setTopicId(topic.id)}>
            {topic.label}
          </Chip>
        ))}
      </div>

      <ResultSummary
        count={pluralize(guides.length, 'guide')}
        canClear={Boolean(query) || topicId !== ANY}
        clearLabel="Clear search & topic"
        onClear={clearAll}
      />

      {guides.length === 0 ? (
        <Card>
          <EmptyState icon={<BookOpen size={20} />} title="No guides match" description="Try another word or pick another topic." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {guides.map((guide) => (
            <CareGuideCard key={guide.id} guide={guide} onOpenMedicine={setSelected} />
          ))}
        </div>
      )}

      <MedicineDetailModal medicine={selected} onSelect={setSelected} onClose={detail.close} />
    </>
  );
};
