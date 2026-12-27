import React from 'react';
import { NotebookWorkspace } from '@/components/notes/notebook/NotebookWorkspace';

export const metadata = {
  title: 'Notebook — AirSend',
  description: 'Hierarchical notes, daily journals, tabs, backlinks, revisions, and quick jump.',
};

export default function NotesPage() {
  return <NotebookWorkspace />;
}
