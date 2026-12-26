import React from 'react';
import { McpTokensSettingsView } from '@/components/settings/subviews/mcp/McpTokensSettingsView';

export const metadata = {
  title: 'AI assistants — General Settings',
  description: 'Access tokens and setup for Claude, Cursor, VS Code and other MCP clients.',
};

export default function McpSettingsPage() {
  return <McpTokensSettingsView />;
}
