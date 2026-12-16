import { BookOpen } from 'lucide-react';
import { useMemo } from 'react';
import { useUrlParam } from '../../shared/hooks/useUrlState';
import { FINANCE_GUIDES, FINANCE_TOPICS } from '../../data/financeGuides';
import { pluralize } from '../../lib/format';
import { ANY, filterGuides } from '../../lib/medicines';
import { Card } from '../../shared/components/Card';
import { Chip } from '../../shared/components/Chip';
import { EmptyState } from '../../shared/components/EmptyState';
import { SearchInput } from '../../shared/components/FormFields';
import { PageHeader } from '../../shared/components/PageHeader';
import { ResultSummary } from '../../shared/components/ResultSummary';
import { CareGuideCard } from '../medicine/CareGuideCard';
import { FinanceDisclaimer } from './FinanceDisclaimer';
import { WhyCard } from './WhyCard';

export const FinanceGuidePage = () => {
  const [query, setQuery] = useUrlParam('q');
  const [topicId, setTopicId] = useUrlParam('topic', ANY);

  const guides = useMemo(() => {
    const topic = FINANCE_TOPICS.find((t) => t.id === topicId);
    const inTopic = topic ? FINANCE_GUIDES.filter((guide) => topic.guideIds.includes(guide.id)) : FINANCE_GUIDES;
    return filterGuides(inTopic, ANY, query);
  }, [topicId, query]);

  const clearAll = () => {
    setQuery('');
    setTopicId(ANY);
  };

  return (
    <>
      <PageHeader
        title="Finance guide"
        description="Cash at home, emergency fund, where to keep savings, gold (online or physical), the Indonesian outlook and spotting scams."
      />
      <FinanceDisclaimer />
      <WhyCard page="guide" className="mb-4" />

      <SearchInput
        className="mb-3"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search (e.g. emas, deposito, LPS, inflasi, pinjol)"
        aria-label="Search finance guides"
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        <Chip isActive={topicId === ANY} onClick={() => setTopicId(ANY)}>
          All topics
        </Chip>
        {FINANCE_TOPICS.map((topic) => (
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
            <CareGuideCard key={guide.id} guide={guide} />
          ))}
        </div>
      )}

    </>
  );
};
