import { ShieldAlert } from 'lucide-react';
import { Notice } from '../../shared/components/Notice';

/** The one disclaimer shown at the top of every Finance page. */
export const FinanceDisclaimer = () => (
  <Notice icon={<ShieldAlert size={16} />} className="mb-4">
    General education, not investment advice. Returns, inflation and prices are assumptions you can change; check the latest rates before
    deciding.
  </Notice>
);
