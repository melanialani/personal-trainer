import { Handshake, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { addDays, formatDate, todayKey } from '../../lib/date';
import { createId } from '../../lib/id';
import { openCommitments, toggleCommitment } from '../../lib/journal';
import { Badge } from '../../shared/components/Badge';
import { Button, IconButton } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { Field, TextInput } from '../../shared/components/FormFields';
import { useAppData } from '../../store/AppDataContext';
import type { JournalEntry } from '../../types';

interface CommitmentsCardProps {
  entry: JournalEntry;
  change: (patch: (entry: JournalEntry) => JournalEntry) => void;
}

/** "Janji / komitmen": what I commit to, and by when. Open ones from earlier days stay listed until ticked off. */
export const CommitmentsCard = ({ entry, change }: CommitmentsCardProps) => {
  const { data, update } = useAppData();
  const today = todayKey();
  const [text, setText] = useState('');
  const [dueDate, setDueDate] = useState(addDays(entry.date, 1));
  const earlier = openCommitments(data.journal, today).filter((item) => item.entryDate !== entry.date);

  const add = () => {
    if (!text.trim()) return;
    change((current) => ({ ...current, commitments: [...current.commitments, { id: createId(), text: text.trim(), dueDate: dueDate || undefined }] }));
    setText('');
  };

  return (
    <Card title="Janji & komitmen" icon={<Handshake />} tone="emerald" subtitle="Untuk besok atau kapan pun — tetap tampil sampai dicentang">
      {entry.commitments.length > 0 && (
        <ul className="mb-3 space-y-2">
          {entry.commitments.map((item) => (
            <li key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand-600"
                checked={Boolean(item.doneDate)}
                aria-label={`Done: ${item.text}`}
                onChange={() =>
                  change((current) => ({
                    ...current,
                    commitments: current.commitments.map((c) => (c.id === item.id ? { ...c, doneDate: c.doneDate ? undefined : today } : c)),
                  }))
                }
              />
              <span className={`min-w-0 flex-1 text-sm ${item.doneDate ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{item.text}</span>
              {item.dueDate && <Badge tone={item.dueDate < today && !item.doneDate ? 'danger' : 'neutral'}>{formatDate(item.dueDate)}</Badge>}
              <IconButton
                label={`Delete: ${item.text}`}
                tone="danger"
                onClick={() => change((current) => ({ ...current, commitments: current.commitments.filter((c) => c.id !== item.id) }))}
              >
                <Trash2 size={16} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_160px_auto] sm:items-end">
        <Field label="Janji baru">
          <TextInput value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="mis. minta maaf ke kakak" />
        </Field>
        <Field label="Kapan">
          <TextInput type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
        <Button icon={<Plus size={16} />} onClick={add} disabled={!text.trim()}>
          Add
        </Button>
      </div>

      {earlier.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="mb-2 text-xs font-semibold text-slate-600">Masih terbuka dari hari lain</p>
          <ul className="space-y-1.5">
            {earlier.map((item) => (
              <li key={item.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-brand-600"
                  checked={false}
                  aria-label={`Done: ${item.text}`}
                  onChange={() => update((current) => ({ ...current, journal: toggleCommitment(current.journal, item.id, today) }))}
                />
                <span className="min-w-0 flex-1 text-slate-800">{item.text}</span>
                {item.dueDate && <Badge tone={item.isOverdue ? 'danger' : 'neutral'}>{item.isOverdue ? 'Lewat · ' : ''}{formatDate(item.dueDate)}</Badge>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
};
