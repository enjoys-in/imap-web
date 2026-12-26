'use client';

import React, { useState } from 'react';
import { Check, Pencil, Plus, Tag, Trash2, X } from '@/components/ui/icons';
import { useMailMetaStore } from '@/stores/useMailMetaStore';
import { CATEGORY_SWATCHES } from '@/lib/categories';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS, SettingsCard, SettingsPage } from '@/components/settings/ui';

const ICON_BUTTON = 'p-1.5 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer';

export function CategoriesSettingsView() {
  const categories = useMailMetaStore((s) => s.categories);
  const addCategory = useMailMetaStore((s) => s.addCategory);
  const updateCategory = useMailMetaStore((s) => s.updateCategory);
  const deleteCategory = useMailMetaStore((s) => s.deleteCategory);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(CATEGORY_SWATCHES[0]);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);

  const nameTaken = (name: string, exceptId?: string) =>
    categories.some((c) => c.id !== exceptId && c.name.toLowerCase() === name.trim().toLowerCase());

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name || nameTaken(name)) return;
    addCategory({ id: `cat-${Date.now()}`, name, color: newColor });
    setNewName('');
  };

  const saveEdit = () => {
    if (!editing || !editing.name.trim() || nameTaken(editing.name, editing.id)) return;
    updateCategory(editing.id, { name: editing.name.trim() });
    setEditing(null);
  };

  return (
    <SettingsPage title="Categories" description="Colour labels for sorting mail. Changes are saved right away.">
      <SettingsCard title="New category" icon={Tag}>
        <form onSubmit={handleAdd} className="flex items-center gap-2">
          <input
            type="color"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            aria-label="Category colour"
            className="w-8 h-8 rounded border-0 p-0 cursor-pointer bg-transparent"
          />
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Category name"
            aria-label="Category name"
            className={`${SETTINGS_INPUT_CLASS} flex-1`}
          />
          <button type="submit" disabled={!newName.trim() || nameTaken(newName)} className={SETTINGS_BUTTON_CLASS}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>
        {nameTaken(newName) && <p className="text-[0.6875rem] text-red-600 dark:text-red-400">A category with this name exists.</p>}
      </SettingsCard>

      <SettingsCard title={`Your categories (${categories.length})`}>
        {categories.length === 0 && <p className="text-neutral-500">No categories.</p>}
        {categories.map((cat) => (
          <div key={cat.id} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <input
                type="color"
                value={cat.color}
                onChange={(e) => updateCategory(cat.id, { color: e.target.value })}
                aria-label={`Colour for ${cat.name}`}
                className="w-5 h-5 rounded-sm border-0 p-0 cursor-pointer bg-transparent shrink-0"
              />
              {editing?.id === cat.id ? (
                <input
                  autoFocus
                  value={editing.name}
                  onChange={(e) => setEditing({ id: cat.id, name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveEdit();
                    if (e.key === 'Escape') setEditing(null);
                  }}
                  aria-label="Category name"
                  className={`${SETTINGS_INPUT_CLASS} flex-1 h-7`}
                />
              ) : (
                <span className="font-semibold text-neutral-800 dark:text-neutral-200 truncate">{cat.name}</span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {editing?.id === cat.id ? (
                <>
                  <button type="button" onClick={saveEdit} aria-label="Save name" className={ICON_BUTTON}><Check className="w-3.5 h-3.5 text-emerald-600" /></button>
                  <button type="button" onClick={() => setEditing(null)} aria-label="Cancel" className={ICON_BUTTON}><X className="w-3.5 h-3.5" /></button>
                </>
              ) : (
                <button type="button" onClick={() => setEditing({ id: cat.id, name: cat.name })} aria-label={`Rename ${cat.name}`} className={ICON_BUTTON}>
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <button type="button" onClick={() => deleteCategory(cat.id)} aria-label={`Delete ${cat.name}`} className={`${ICON_BUTTON} hover:text-red-500`}>
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </SettingsCard>
    </SettingsPage>
  );
}
