'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bot, KeyRound, Plug, Trash2 } from 'lucide-react';
import { SettingsCard, SettingsPage } from '@/components/settings/ui';
import { CopyField } from '@/components/settings/subviews/calendar/CopyField';
import {
  createMcpToken,
  listMcpTokens,
  mcpServerUrl,
  revokeMcpToken,
  type CreatedMcpToken,
  type McpToken,
} from '@/lib/api/handlers/mcpTokens';
import { useAlertStore } from '@/stores/useAlertStore';
import { useToastStore } from '@/stores/useToastStore';
import { ThemedSelect } from '@/components/ui/ThemedSelect';

const EXPIRY_CHOICES = [30, 90, 180, 365] as const;

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');

/**
 * Settings → General → AI assistants: tokens that let Claude, Cursor, VS Code
 * and other MCP clients work with this mailbox, plus setup snippets.
 */
export function McpTokensSettingsView() {
  const [tokens, setTokens] = useState<McpToken[] | null>(null);
  const [name, setName] = useState('');
  const [days, setDays] = useState<number>(90);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<CreatedMcpToken | null>(null);
  const toast = useToastStore((s) => s.addToast);

  const reload = useCallback(async () => {
    try {
      setTokens(await listMcpTokens());
    } catch (err) {
      setTokens([]);
      toast({ title: 'Could not load tokens', description: (err as Error)?.message ?? '', type: 'error' });
    }
  }, [toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    const label = name.trim();
    if (!label) return;
    setCreating(true);
    try {
      const token = await createMcpToken(label, days);
      setCreated(token);
      setName('');
      await reload();
    } catch (err) {
      toast({ title: 'Could not create the token', description: (err as Error)?.message ?? '', type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (token: McpToken) => {
    const ok = await useAlertStore.getState().showConfirm({
      title: token.viaOAuth ? `Disconnect ${token.name}?` : `Revoke "${token.name}"?`,
      description: 'Assistants using it lose access to your mailbox at once.',
      type: 'warning',
      confirmText: token.viaOAuth ? 'Disconnect' : 'Revoke',
      cancelText: 'Cancel',
    });
    if (!ok) return;
    try {
      await revokeMcpToken(token.id);
      if (created?.id === token.id) setCreated(null);
      await reload();
    } catch (err) {
      toast({ title: 'Could not revoke the token', description: (err as Error)?.message ?? '', type: 'error' });
    }
  };

  const url = mcpServerUrl();
  const secret = created?.token ?? 'asm_…';

  return (
    <SettingsPage
      title="AI assistants"
      description="Let Claude, Cursor, VS Code and other MCP clients read, search, organise and send mail for this account."
    >
      <SettingsCard title="Create an access token" icon={KeyRound}>
        <form onSubmit={create} className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[200px] space-y-1">
            <span className="block text-[0.6875rem] font-medium text-neutral-500">Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="Cursor on my laptop"
              className="w-full h-8 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[0.6875rem] font-medium text-neutral-500">Expires after</span>
            <ThemedSelect
              value={days}
              options={EXPIRY_CHOICES.map((choice) => ({ value: choice, label: `${choice} days` }))}
              onChange={(choice) => setDays(Number(choice))}
              aria-label="Expires after"
              className="h-8 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2 text-xs"
            />
          </label>
          <button
            type="submit"
            disabled={creating || !name.trim()}
            className="h-8 rounded-md bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {creating ? 'Creating…' : 'Create token'}
          </button>
        </form>
        {created && (
          <div className="mt-4 space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
            <p className="text-[0.6875rem] font-medium text-amber-900 dark:text-amber-200">
              Copy this token now. It is shown only once.
            </p>
            <CopyField label="Access token" value={created.token} />
          </div>
        )}
      </SettingsCard>

      <SettingsCard title="Connected assistants and tokens" icon={Bot}>
        {tokens === null ? (
          <p className="text-neutral-500">Loading…</p>
        ) : tokens.length === 0 ? (
          <p className="text-neutral-500">No tokens yet. Apps connected from claude.ai or ChatGPT appear here too.</p>
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {tokens.map((token) => (
              <li key={token.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {token.name}
                    {token.viaOAuth && (
                      <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-[0.625rem] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        connected app
                      </span>
                    )}
                  </p>
                  <p className="text-[0.6875rem] text-neutral-500">
                    {token.viaOAuth ? 'OAuth' : `${token.prefix}…`} · created {formatDate(token.createdAt)} · last used{' '}
                    {formatDate(token.lastUsedAt)} · expires {formatDate(token.expiresAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void revoke(token)}
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[0.6875rem] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {token.viaOAuth ? 'Disconnect' : 'Revoke'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <SettingsCard title="Connect an assistant" icon={Plug}>
        <div className="space-y-3">
          <CopyField label="Server URL" value={url} />
          <CopyField
            label="Claude Code"
            value={`claude mcp add --transport http airsend-mail ${url} --header "Authorization: Bearer ${secret}"`}
          />
          <CopyField
            label="Cursor (.cursor/mcp.json)"
            value={JSON.stringify(
              { mcpServers: { 'airsend-mail': { url, headers: { Authorization: `Bearer ${secret}` } } } },
              null,
              0
            )}
          />
          <p className="text-[0.6875rem] text-neutral-500">
            claude.ai and ChatGPT need no token: add a custom connector with the server URL and sign in when asked.
          </p>
        </div>
      </SettingsCard>
    </SettingsPage>
  );
}
