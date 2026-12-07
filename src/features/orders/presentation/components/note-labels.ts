import { useTranslation } from 'react-i18next';

import type { NoteCode } from '../../domain';

/** Kitchen notes are codes on the wire (G15); this turns them into the current language. */
export const useNoteLabels = () => {
  const { t } = useTranslation('orders');
  const label = (note: NoteCode) => t(`notes.${note}`);
  return {
    label,
    /** "Không cay, Ít đá", or '' when there are none. */
    join: (notes: readonly NoteCode[]) => notes.map(label).join(', '),
  };
};
