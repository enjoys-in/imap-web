'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Check, Edit2, X } from 'lucide-react';
import { useToastStore } from '@/stores';
import { useMailMetaStore } from '@/stores/useMailMetaStore';

export function CategoriesSettingsView() {
  const categories = useMailMetaStore((s) => s.categories);
  const addCategory = useMailMetaStore((s) => s.addCategory);
  const updateCategory = useMailMetaStore((s) => s.updateCategory);
  const deleteCategory = useMailMetaStore((s) => s.deleteCategory);

  const [newName, setNewName] = useState('');
  const [selectedColor, setSelectedColor] = useState('#0078d4');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const addToast = useToastStore((s) => s.addToast);

  const handleAdd = () => {
    if (!newName.trim()) return;
    const item = { id: `cat-${Date.now()}`, name: newName.trim(), color: selectedColor };
    addCategory(item);
    setNewName('');
    addToast({ title: 'Category added', description: `Created "${item.name}"`, type: 'success' });
  };

  const handleDelete = (id: string, name: string) => {
    deleteCategory(id);
    addToast({ title: 'Category deleted', description: `Removed "${name}"`, type: 'info' });
  };

  const handleStartEdit = (id: string, name: string) => {
    setEditingId(id);
    setEditName(name);
  };

  const handleSaveEdit = (id: string) => {
    if (!editName.trim()) return;
    updateCategory(id, { name: editName.trim() });
    setEditingId(null);
    addToast({ title: 'Category updated', type: 'success' });
  };

  return (
    <div className="max-w-3xl space-y-6 text-xs text-neutral-800 dark:text-neutral-200">
      <div>
        <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">Categories</h2>
        <p className="text-neutral-500 mt-0.5">
          Organize and tag email conversations and calendar events by color. Saved across sessions.
        </p>
      </div>

      <div className="p-3 bg-neutral-50 dark:bg-[#1a1a1a] rounded-lg border border-neutral-200 dark:border-neutral-800 flex items-center gap-2.5">
        <input
          type="color"
          value={selectedColor}
          onChange={(e) => setSelectedColor(e.target.value)}
          className="w-8 h-8 rounded border-0 p-0 cursor-pointer bg-transparent"
          aria-label="Category color"
        />
        <input
          type="text"
          placeholder="New category name..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          className="h-8 px-2.5 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs flex-1"
        />
        <button
          onClick={handleAdd}
          className="h-8 px-3 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded font-medium flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add category</span>
        </button>
      </div>

      <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg divide-y divide-neutral-200 dark:divide-neutral-800 bg-white dark:bg-[#1c1c1c] overflow-hidden">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="p-3 flex items-center justify-between gap-2 hover:bg-neutral-50 dark:hover:bg-[#222222] transition-colors"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <input
                type="color"
                value={cat.color}
                onChange={(e) => updateCategory(cat.id, { color: e.target.value })}
                aria-label={`Color for ${cat.name}`}
                className="w-5 h-5 rounded-sm border-0 p-0 cursor-pointer bg-transparent shrink-0"
              />
              {editingId === cat.id ? (
                <div className="flex items-center gap-1.5 flex-1">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(cat.id)}
                    className="h-7 px-2 rounded border border-[#0078d4] bg-white dark:bg-[#252525] text-xs flex-1"
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveEdit(cat.id)}
                    className="p-1 text-emerald-500 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="p-1 text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200 truncate">
                    {cat.name}
                  </span>
                  {cat.shortcut && (
                    <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-[#282828] text-[10px] text-neutral-500 font-mono">
                      {cat.shortcut}
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {editingId !== cat.id && (
                <button
                  onClick={() => handleStartEdit(cat.id, cat.name)}
                  className="p-1.5 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded transition-colors cursor-pointer"
                  title="Rename category"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => handleDelete(cat.id, cat.name)}
                className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-neutral-400 hover:text-red-500 rounded transition-colors cursor-pointer"
                title="Delete category"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
