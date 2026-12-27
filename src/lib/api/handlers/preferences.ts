import { ApiHttpError, apiClient, type ApiRequestOptions } from '../client';
import type { JsonObject } from '@/lib/preferences/mergePatch';

export interface ServerPreferences {
  settings: JsonObject;
  revision: number;
}

interface PreferencesResponse<T> {
  success?: boolean;
  message?: string;
  result?: T | null;
}

const PATH = '/preferences';
const INVALID_SETTINGS = 422;

export const isRejectedByServer = (error: unknown): error is ApiHttpError =>
  error instanceof ApiHttpError && error.httpStatus === INVALID_SETTINGS;

function resultOf<T>(response: PreferencesResponse<T>): T {
  if (response?.success === true && response.result) return response.result;
  throw new Error('The server cannot store settings yet.');
}

export async function getPreferences(options: ApiRequestOptions): Promise<ServerPreferences> {
  return resultOf(await apiClient.get<PreferencesResponse<ServerPreferences>>(PATH, options));
}

export async function patchPreferences(changes: JsonObject, options: ApiRequestOptions): Promise<{ revision: number }> {
  return resultOf(await apiClient.patch<PreferencesResponse<{ revision: number }>>(PATH, { settings: changes }, options));
}
