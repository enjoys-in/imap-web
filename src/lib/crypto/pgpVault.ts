export function detectKeyType(armored: string): 'pgp' | 'smime' | null {
  const trimmed = armored.trim();
  if (trimmed.includes('BEGIN PGP PUBLIC KEY BLOCK')) return 'pgp';
  if (trimmed.includes('BEGIN CERTIFICATE') || trimmed.includes('BEGIN PKCS7')) return 'smime';
  return null;
}

export async function computeKeyFingerprint(armored: string): Promise<string> {
  const normalized = armored.replace(/\s+/g, '');
  const bytes = new TextEncoder().encode(normalized);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    return hex.slice(0, 32).replace(/(.{4})/g, '$1 ').trim();
  }
  return normalized.slice(0, 24).toUpperCase();
}
