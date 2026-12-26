'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Plus, Trash2, Bold, Italic, Underline, Link2, Image as ImageIcon,
  RemoveFormatting, Save, AtSign, Check
} from 'lucide-react';
import { useAccounts } from '@/hooks/useEmailsQuery';
import { useToastStore } from '@/stores';
import { useMailMetaStore } from '@/stores/useMailMetaStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export function SignaturesSettingsView() {
  const { data: accountsData } = useAccounts();
  const accounts = accountsData ?? [];
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const activeAccountId = selectedAccountId || accounts[0]?.id || 'default';

  const signatures = useMailMetaStore((s) => s.signatures);
  const addSignature = useMailMetaStore((s) => s.addSignature);
  const updateSignature = useMailMetaStore((s) => s.updateSignature);
  const deleteSignature = useMailMetaStore((s) => s.deleteSignature);
  const defaultNewMap = useMailMetaStore((s) => s.defaultNewSigByAccount);
  const defaultReplyMap = useMailMetaStore((s) => s.defaultReplySigByAccount);
  const setDefaultNewSig = useMailMetaStore((s) => s.setDefaultNewSig);
  const setDefaultReplySig = useMailMetaStore((s) => s.setDefaultReplySig);
  const aliases = useMailMetaStore((s) => s.aliases);
  const addAlias = useMailMetaStore((s) => s.addAlias);
  const deleteAlias = useMailMetaStore((s) => s.deleteAlias);
  const setDefaultAlias = useMailMetaStore((s) => s.setDefaultAlias);
  const updateGeneral = useGeneralSettingsStore((s) => s.updateSettings);
  const addToast = useToastStore((s) => s.addToast);

  const [activeSigId, setActiveSigId] = useState('');
  const [newSigName, setNewSigName] = useState('');
  const [aliasName, setAliasName] = useState('');
  const [aliasEmail, setAliasEmail] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);

  const activeSig = signatures.find((s) => s.id === activeSigId) || signatures[0];
  const forNewMessages = defaultNewMap[activeAccountId] || 'none';
  const forReplies = defaultReplyMap[activeAccountId] || 'none';
  const accountAliases = aliases.filter((a) => a.accountId === activeAccountId);

  const activeSigIdResolved = activeSig?.id;
  const activeSigHtml = activeSig?.html;
  useEffect(() => {
    if (editorRef.current && activeSigIdResolved && activeSigHtml !== undefined) {
      if (editorRef.current.innerHTML !== activeSigHtml) {
        editorRef.current.innerHTML = activeSigHtml;
      }
    }
  }, [activeSigIdResolved, activeSigHtml]);

  const execFormat = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    if (activeSig && editorRef.current) {
      updateSignature(activeSig.id, {
        html: editorRef.current.innerHTML,
        text: editorRef.current.innerText,
      });
    }
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter link URL (https://...)');
    if (url && /^https?:\/\//i.test(url.trim())) execFormat('createLink', url.trim());
  };

  const handleInsertImage = () => {
    const url = window.prompt('Enter logo/image URL (https://...)');
    if (url && /^https?:\/\//i.test(url.trim())) execFormat('insertImage', url.trim());
  };

  const handleCreateSignature = () => {
    const name = newSigName.trim() || `Signature ${signatures.length + 1}`;
    const owner = accounts.find((a) => a.id === activeAccountId) || accounts[0];
    const text = `Best regards,\n${owner?.displayName || ''}`.trim();
    const sig = {
      id: `sig-${Date.now()}`,
      name,
      html: text.replace(/\n/g, '<br/>'),
      text,
      accountId: activeAccountId,
    };
    addSignature(sig);
    setActiveSigId(sig.id);
    setNewSigName('');
    addToast({ title: 'Signature created', description: `Created "${name}"`, type: 'success' });
  };

  const handleSave = () => {
    const defSig = signatures.find((s) => s.id === forNewMessages);
    updateGeneral({ emailSignature: defSig?.text || activeSig?.text || '' });
    addToast({ title: 'Signatures saved', description: 'Persisted signatures and defaults.', type: 'success' });
  };

  const handleAddAlias = () => {
    if (!aliasEmail.trim() || !aliasEmail.includes('@')) return;
    addAlias({
      id: `alias-${Date.now()}`,
      displayName: aliasName.trim() || aliasEmail.trim().split('@')[0],
      email: aliasEmail.trim(),
      accountId: activeAccountId,
      isDefault: accountAliases.length === 0,
    });
    setAliasName('');
    setAliasEmail('');
    addToast({ title: 'Send-as alias added', type: 'success' });
  };

  return (
    <div className="max-w-3xl space-y-6 text-xs text-neutral-800 dark:text-neutral-200 pb-12">
      <div>
        <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">Signatures & Send-As Aliases</h2>
        <p className="text-neutral-500 mt-0.5">
          Create rich HTML signatures with links and logos, configure defaults per account, and manage send-as identities.
        </p>
      </div>

      {/* Account Selector */}
      <div className="p-3 bg-neutral-50 dark:bg-[#1a1a1a] rounded-lg border border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
        <label className="font-semibold text-neutral-700 dark:text-neutral-300">Select account:</label>
        <select
          value={activeAccountId}
          onChange={(e) => setSelectedAccountId(e.target.value)}
          className="h-8 px-2 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs"
        >
          {accounts.length === 0 && <option value="default">Default Account</option>}
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.email} ({a.accountType || 'IMAP'})
            </option>
          ))}
        </select>
      </div>

      {/* Signature Name & List */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="New signature name..."
            value={newSigName}
            onChange={(e) => setNewSigName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateSignature()}
            className="h-8 px-2.5 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs flex-1"
          />
          <button
            type="button"
            onClick={handleCreateSignature}
            className="h-8 px-3 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {signatures.map((sig) => (
            <div
              key={sig.id}
              onClick={() => setActiveSigId(sig.id)}
              className={`px-3 py-1.5 rounded-md border flex items-center gap-2 cursor-pointer font-medium transition-colors ${
                activeSig?.id === sig.id
                  ? 'bg-[#c7e0f4]/50 border-[#0078d4] text-[#0078d4] dark:bg-[#252525] dark:text-white dark:border-[#0078d4]'
                  : 'bg-white dark:bg-[#202020] border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-[#252525]'
              }`}
            >
              <span>{sig.name}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteSignature(sig.id);
                  if (activeSigId === sig.id) setActiveSigId('');
                }}
                className="hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Rich HTML Editor */}
      {activeSig && (
        <div className="space-y-2 border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 bg-white dark:bg-[#1c1c1c]">
          <div className="flex flex-wrap items-center gap-1 pb-2 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500">
            <span className="font-semibold text-neutral-700 dark:text-neutral-300 mr-2">{activeSig.name}:</span>
            <button type="button" onClick={() => execFormat('bold')} title="Bold" className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"><Bold className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => execFormat('italic')} title="Italic" className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"><Italic className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => execFormat('underline')} title="Underline" className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"><Underline className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={handleInsertLink} title="Insert link" className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"><Link2 className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={handleInsertImage} title="Insert image URL" className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"><ImageIcon className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => execFormat('removeFormat')} title="Clear formatting" className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"><RemoveFormatting className="w-3.5 h-3.5" /></button>
          </div>
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={() => {
              if (editorRef.current) {
                updateSignature(activeSig.id, {
                  html: editorRef.current.innerHTML,
                  text: editorRef.current.innerText,
                });
              }
            }}
            className="min-h-[120px] p-2 bg-transparent text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none leading-relaxed prose prose-sm dark:prose-invert max-w-none"
          />
        </div>
      )}

      {/* Default Signatures */}
      <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
        <h3 className="font-bold text-neutral-900 dark:text-neutral-100">Default signatures</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-neutral-500 mb-1">For new messages:</label>
            <select
              value={forNewMessages}
              onChange={(e) => setDefaultNewSig(activeAccountId, e.target.value)}
              className="w-full h-8 px-2 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs"
            >
              <option value="none">(none)</option>
              {signatures.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">For replies/forwards:</label>
            <select
              value={forReplies}
              onChange={(e) => setDefaultReplySig(activeAccountId, e.target.value)}
              className="w-full h-8 px-2 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs"
            >
              <option value="none">(none)</option>
              {signatures.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="h-8 px-4 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded font-medium flex items-center gap-1.5 cursor-pointer shadow-xs"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save defaults</span>
        </button>
      </div>

      {/* Send-As Aliases */}
      <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
        <h3 className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
          <AtSign className="w-4 h-4 text-[#0078d4]" />
          <span>Send-As Aliases</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Display name"
            value={aliasName}
            onChange={(e) => setAliasName(e.target.value)}
            className="h-8 px-2.5 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs w-44"
          />
          <input
            type="email"
            placeholder="alias@domain.com"
            value={aliasEmail}
            onChange={(e) => setAliasEmail(e.target.value)}
            className="h-8 px-2.5 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs flex-1 min-w-[180px]"
          />
          <button
            type="button"
            onClick={handleAddAlias}
            className="h-8 px-3 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add alias</span>
          </button>
        </div>
        {accountAliases.length > 0 && (
          <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg divide-y divide-neutral-200 dark:divide-neutral-800 bg-white dark:bg-[#1c1c1c]">
            {accountAliases.map((a) => (
              <div key={a.id} className="p-2.5 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">{a.displayName}</span>
                  <span className="text-neutral-500 ml-2">&lt;{a.email}&gt;</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDefaultAlias(a.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      a.isDefault ? 'bg-[#0078d4] text-white' : 'border border-neutral-300 dark:border-neutral-700 text-neutral-500'
                    }`}
                  >
                    {a.isDefault ? <span className="flex items-center gap-1"><Check className="w-2.5 h-2.5" />Default</span> : 'Set default'}
                  </button>
                  <button type="button" onClick={() => deleteAlias(a.id)} className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
