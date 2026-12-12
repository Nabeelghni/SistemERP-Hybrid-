async function digest(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(plain: string): Promise<string> {
  const salt = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  return `sha256:${salt}:${await digest(`${salt}:${plain}`)}`;
}

export async function passwordMatches(plain: string, stored: string): Promise<boolean> {
  if (!stored) return false;
  if (!stored.startsWith('sha256:')) return plain === stored;
  const parts = stored.split(':');
  if (parts.length >= 3) {
    const salt = parts[1];
    return `sha256:${salt}:${await digest(`${salt}:${plain}`)}` === stored;
  }
  return `sha256:${await digest(plain)}` === stored;
}

export function recoveryKeyFor(username: string): string {
  let hash = 2166136261;
  for (const char of username.trim().toLowerCase()) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  const code = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6);
  return `HY-${username.trim().slice(0, 6).toUpperCase()}-${code}`;
}
