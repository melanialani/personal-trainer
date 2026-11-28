import { useEffect, useState } from 'react';
import { JOURNAL_PROMPTS } from '../../data/journal';
import { Checkbox } from '../../shared/components/FormFields';
import { Modal } from '../../shared/components/Modal';
import { ModalActions } from '../../shared/components/ModalActions';
import { useAppData } from '../../store/AppDataContext';

/** Choose which writing prompts the journal shows. Hiding a prompt keeps what was already written under it. */
export const PromptSettingsModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const { data, update } = useAppData();
  const [hidden, setHidden] = useState<string[]>(data.journalPrefs.hiddenPrompts);

  useEffect(() => {
    if (isOpen) setHidden(data.journalPrefs.hiddenPrompts);
    // Reset only when the modal opens.
  }, [isOpen]);

  const handleSave = () => {
    update((current) => ({ ...current, journalPrefs: { ...current.journalPrefs, hiddenPrompts: hidden } }));
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      title="Journal questions"
      description="Show only the questions you use. Hidden ones keep what you already wrote."
      onClose={onClose}
      footer={<ModalActions onCancel={onClose} onSave={handleSave} isSaveDisabled={hidden.length === JOURNAL_PROMPTS.length} />}
    >
      <div className="space-y-2.5">
        {JOURNAL_PROMPTS.map((prompt) => (
          <div key={prompt.id}>
            <Checkbox
              label={prompt.label}
              checked={!hidden.includes(prompt.id)}
              onChange={(checked) => setHidden((current) => (checked ? current.filter((id) => id !== prompt.id) : [...current, prompt.id]))}
            />
          </div>
        ))}
      </div>
      {hidden.length === JOURNAL_PROMPTS.length && <p className="mt-3 text-xs text-rose-700 dark:text-rose-300">Keep at least one question.</p>}
    </Modal>
  );
};
