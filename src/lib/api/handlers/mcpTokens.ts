import { apiClient } from '../client';
import { getClientConfig } from '@/config/clientConfig';

/** An access token for AI assistants (MCP). The secret itself is shown only once, at creation. */
export interface McpToken {
  id: number;
  name: string;
  /** First characters of the token, to recognise it. */
  prefix: string;
  /** True for apps connected through OAuth (claude.ai, ChatGPT) rather than a pasted token. */
  viaOAuth: boolean;
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface CreatedMcpToken extends McpToken {
  token: string;
}

const resultOf = <T>(body: unknown): T =>
  (body && typeof body === 'object' && 'result' in body ? (body as { result: T }).result : body) as T;

export async function listMcpTokens(): Promise<McpToken[]> {
  const list = resultOf<McpToken[]>(await apiClient.get<unknown>('/mcp-tokens'));
  return Array.isArray(list) ? list : [];
}

export async function createMcpToken(name: string, expiresInDays: number): Promise<CreatedMcpToken> {
  return resultOf<CreatedMcpToken>(await apiClient.post<unknown>('/mcp-tokens', { name, expiresInDays }));
}

export async function revokeMcpToken(id: number): Promise<void> {
  await apiClient.delete(`/mcp-tokens/${id}`);
}

/** The MCP endpoint assistants connect to. */
export function mcpServerUrl(): string {
  return `${(getClientConfig().baseUrl ?? '').replace(/\/+$/, '')}/mcp`;
}
