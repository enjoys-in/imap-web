import {
  Archive20Filled, Delete20Filled, Drafts20Filled, Folder20Filled, MailInbox20Filled, Send20Filled, Warning20Filled,
  type FluentIcon,
} from '@fluentui/react-icons';
import type { SpecialFolder } from '@/types';

interface FolderGlyph {
  Icon: FluentIcon;
  color: string;
}

const OTHER: FolderGlyph = { Icon: Folder20Filled, color: '#22a06b' };

const GLYPHS: Partial<Record<SpecialFolder, FolderGlyph>> = {
  Inbox: { Icon: MailInbox20Filled, color: '#2f9cf4' },
  Sent: { Icon: Send20Filled, color: '#00a8f3' },
  Drafts: { Icon: Drafts20Filled, color: '#d946ef' },
  Archive: { Icon: Archive20Filled, color: '#8b5cf6' },
  Junk: { Icon: Warning20Filled, color: '#f59e0b' },
  Trash: { Icon: Delete20Filled, color: '#ff5b4d' },
};

/** Filled, coloured folder icons, used by the Vivid look. */
export const folderGlyph = (special: SpecialFolder): FolderGlyph => GLYPHS[special] ?? OTHER;
