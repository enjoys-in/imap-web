import React from 'react';
import { NotesPageView } from '@/components/notes/NotesPageView';

export const metadata = {
  title: 'Sticky Notes — AirSend',
  description: 'Quick capture sticky notes, meeting memos, and color-tagged scratchpads.',
};

export default function StickyNotesPage() {
  return <NotesPageView />;
}
