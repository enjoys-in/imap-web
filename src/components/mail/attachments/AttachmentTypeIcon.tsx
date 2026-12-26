'use client';

import React from 'react';
import {
  Archive,
  Calendar,
  File,
  FileCode,
  FileSpreadsheet,
  FileText,
  Image,
  Layout,
  User,
  Video,
  Volume2,
  type LucideIcon,
} from '@/components/ui/icons';
import type { AttachmentIconGroup } from '@/lib/attachments/attachmentKind';
import { cn } from '@/lib/utils';

const ICONS: Record<AttachmentIconGroup, { Icon: LucideIcon; color: string }> = {
  image: { Icon: Image, color: 'text-violet-500' },
  pdf: { Icon: FileText, color: 'text-red-500' },
  text: { Icon: FileText, color: 'text-neutral-500' },
  csv: { Icon: FileSpreadsheet, color: 'text-emerald-600' },
  json: { Icon: FileCode, color: 'text-amber-600' },
  audio: { Icon: Volume2, color: 'text-pink-500' },
  video: { Icon: Video, color: 'text-indigo-500' },
  calendar: { Icon: Calendar, color: 'text-[#0078d4]' },
  vcard: { Icon: User, color: 'text-teal-600' },
  archive: { Icon: Archive, color: 'text-yellow-600' },
  spreadsheet: { Icon: FileSpreadsheet, color: 'text-emerald-600' },
  document: { Icon: FileText, color: 'text-blue-600' },
  presentation: { Icon: Layout, color: 'text-orange-500' },
  other: { Icon: File, color: 'text-neutral-500' },
};

export function AttachmentTypeIcon({ group, className }: { group: AttachmentIconGroup; className?: string }) {
  const { Icon, color } = ICONS[group] ?? ICONS.other;
  return <Icon className={cn('shrink-0', color, className)} aria-hidden />;
}
