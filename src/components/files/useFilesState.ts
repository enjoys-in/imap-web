'use client';

import { useState, useEffect } from 'react';
import { getCachedEmails } from '@/lib/idb/mailCacheDb';
import { useMailStore } from '@/stores/useMailStore';
import { formatFileSize } from '@/lib/utils';

export type FileCategory = 'all' | 'attachments' | 'recent' | 'shared' | 'starred' | 'trash';
export type FileType = 'all' | 'pdf' | 'doc' | 'spreadsheet' | 'image' | 'archive';

export interface StorageFolder {
  id: string;
  name: string;
  fileCount: number;
  updatedAt: string;
  isFavorite?: boolean;
}

export interface StorageFile {
  id: string;
  name: string;
  folderId?: string;
  type: 'pdf' | 'doc' | 'spreadsheet' | 'image' | 'archive';
  size: string;
  sizeBytes: number;
  updatedAt: string;
  isStarred: boolean;
  isEmailAttachment?: boolean;
  emailSubject?: string;
  sender?: string;
  emailId?: string;
  folderName?: string;
}

const META_STORAGE_KEY = 'airsend_files_meta_v1';

function detectFileType(filename: string, contentType?: string): StorageFile['type'] {
  const lower = `${filename} ${contentType || ''}`.toLowerCase();
  if (lower.includes('pdf')) return 'pdf';
  if (lower.includes('xls') || lower.includes('csv') || lower.includes('spreadsheet') || lower.includes('sheet')) return 'spreadsheet';
  if (lower.includes('png') || lower.includes('jpg') || lower.includes('jpeg') || lower.includes('webp') || lower.includes('gif') || lower.includes('image/')) return 'image';
  if (lower.includes('zip') || lower.includes('rar') || lower.includes('7z') || lower.includes('tar') || lower.includes('gz')) return 'archive';
  return 'doc';
}

interface FilesMeta {
  customFolders: StorageFolder[];
  uploadedFiles: StorageFile[];
  starredIds: string[];
  deletedIds: string[];
}

function loadMeta(): FilesMeta {
  if (typeof window === 'undefined') {
    return { customFolders: [], uploadedFiles: [], starredIds: [], deletedIds: [] };
  }
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return { customFolders: [], uploadedFiles: [], starredIds: [], deletedIds: [] };
    const p = JSON.parse(raw);
    return {
      customFolders: Array.isArray(p.customFolders) ? p.customFolders : [],
      uploadedFiles: Array.isArray(p.uploadedFiles) ? p.uploadedFiles : [],
      starredIds: Array.isArray(p.starredIds) ? p.starredIds : [],
      deletedIds: Array.isArray(p.deletedIds) ? p.deletedIds : [],
    };
  } catch {
    return { customFolders: [], uploadedFiles: [], starredIds: [], deletedIds: [] };
  }
}

function saveMeta(meta: FilesMeta) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {}
}

export function useFilesState() {
  const liveEmails = useMailStore((s) => s.localEmails);
  const [meta, setMeta] = useState<FilesMeta>(() => loadMeta());
  const [emailFiles, setEmailFiles] = useState<StorageFile[]>([]);
  const [activeCategory, setActiveCategory] = useState<FileCategory>('all');
  const [selectedType, setSelectedType] = useState<FileType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewFile, setPreviewFile] = useState<StorageFile | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCachedEmails()
      .then((cached) => {
        if (cancelled) return;
        const map = new Map<string, StorageFile>();
        const combined = [...liveEmails, ...cached];
        for (const msg of combined) {
          if (!msg.attachments?.length) continue;
          msg.attachments.forEach((att, idx) => {
            const name = att.filename || `attachment-${idx + 1}`;
            const id = `att-${msg.id}-${idx}-${name}`;
            if (map.has(id)) return;
            const sizeBytes = Number(att.size) || 0;
            map.set(id, {
              id,
              name,
              folderId: 'fld-mail-att',
              type: detectFileType(name, att.contentType),
              size: formatFileSize(sizeBytes),
              sizeBytes,
              updatedAt: msg.date ? new Date(msg.date).toLocaleDateString() : 'Unknown',
              isStarred: false,
              isEmailAttachment: true,
              emailSubject: msg.subject || '(No subject)',
              sender: msg.fromName || msg.fromAddress,
              emailId: msg.id,
              folderName: msg.folderId,
            });
          });
        }
        setEmailFiles(Array.from(map.values()));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [liveEmails]);

  const starredSet = new Set(meta.starredIds);
  const deletedSet = new Set(meta.deletedIds);

  const allFiles: StorageFile[] = [...meta.uploadedFiles, ...emailFiles].map((f) => ({
    ...f,
    isStarred: starredSet.has(f.id) || f.isStarred,
  }));

  const activeFiles = allFiles.filter((f) =>
    activeCategory === 'trash' ? deletedSet.has(f.id) : !deletedSet.has(f.id)
  );

  const folders: StorageFolder[] = [
    {
      id: 'fld-mail-att',
      name: 'Mail Attachments',
      fileCount: emailFiles.filter((f) => !deletedSet.has(f.id)).length,
      updatedAt: 'Synced from IMAP cache',
      isFavorite: true,
    },
    ...meta.customFolders,
  ];

  const filteredFiles = activeFiles.filter((f) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !f.name.toLowerCase().includes(q) &&
        !f.sender?.toLowerCase().includes(q) &&
        !f.emailSubject?.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (activeCategory === 'attachments' && !f.isEmailAttachment) return false;
    if (activeCategory === 'starred' && !f.isStarred) return false;
    if (selectedType !== 'all' && f.type !== selectedType) return false;
    return true;
  });

  const updateMeta = (updater: (prev: FilesMeta) => FilesMeta) => {
    setMeta((prev) => {
      const next = updater(prev);
      saveMeta(next);
      return next;
    });
  };

  const toggleStar = (fileId: string) => {
    updateMeta((prev) => {
      const has = prev.starredIds.includes(fileId);
      return {
        ...prev,
        starredIds: has
          ? prev.starredIds.filter((id) => id !== fileId)
          : [...prev.starredIds, fileId],
      };
    });
  };

  const deleteFile = (fileId: string) => {
    updateMeta((prev) => ({
      ...prev,
      deletedIds: prev.deletedIds.includes(fileId)
        ? prev.deletedIds.filter((id) => id !== fileId)
        : [...prev.deletedIds, fileId],
    }));
    if (previewFile?.id === fileId) setPreviewFile(null);
  };

  const createFolder = (name: string) => {
    const fld: StorageFolder = {
      id: `fld-${Date.now()}`,
      name,
      fileCount: 0,
      updatedAt: 'Just now',
    };
    updateMeta((prev) => ({ ...prev, customFolders: [fld, ...prev.customFolders] }));
    setIsNewFolderOpen(false);
  };

  const uploadFile = (name: string, type: StorageFile['type'], size: string) => {
    const newFile: StorageFile = {
      id: `file-${Date.now()}`,
      name,
      type,
      size,
      sizeBytes: 0,
      updatedAt: 'Just now',
      isStarred: false,
    };
    updateMeta((prev) => ({ ...prev, uploadedFiles: [newFile, ...prev.uploadedFiles] }));
    setIsUploadOpen(false);
  };

  return {
    folders,
    files: filteredFiles,
    totalFilesCount: allFiles.filter((f) => !deletedSet.has(f.id)).length,
    activeCategory,
    setActiveCategory,
    selectedType,
    setSelectedType,
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    previewFile,
    setPreviewFile,
    isUploadOpen,
    setIsUploadOpen,
    isNewFolderOpen,
    setIsNewFolderOpen,
    toggleStar,
    deleteFile,
    createFolder,
    uploadFile,
  };
}
