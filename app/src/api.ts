import { apiBaseUrl } from './config';
import type { Profile } from './db/repo';

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
    // "password: Password must be…" → "Password must be…"
    return body.message.replace(/^[a-z_.0-9]+: /, '');
  }
  return `Request failed (${status})`;
}

function asProfile(value: unknown): Profile {
  const r = (value ?? {}) as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.email !== 'string') throw new Error('Profile response was incomplete');
  return {
    user_id: r.id,
    email: r.email,
    name: typeof r.name === 'string' ? r.name : null,
    program_start: typeof r.program_start === 'string' ? r.program_start.slice(0, 10) : new Date().toISOString().slice(0, 10),
  };
}

export type AuthInput = { mode: 'signin' | 'signup'; email: string; password: string; name?: string };

export async function authenticate(input: AuthInput): Promise<{ jwt: string; profile: Profile }> {
  const response = await fetch(`${apiBaseUrl()}/api/auth/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const body = await readBody(response);
  if (!response.ok) throw new Error(errorMessage(body, response.status));
  const record = (body ?? {}) as Record<string, unknown>;
  if (typeof record.jwt !== 'string') throw new Error('Sign-in response did not include a token');
  return { jwt: record.jwt, profile: asProfile(record.user) };
}

export async function getMe(jwt: string): Promise<Profile> {
  const response = await fetch(`${apiBaseUrl()}/api/me`, { headers: { Authorization: `Bearer ${jwt}` } });
  const body = await readBody(response);
  if (!response.ok) throw new Error(errorMessage(body, response.status));
  return asProfile(body);
}

export type DemoInfo = { video_url: string; steps: string[] };

/** null means MuscleWiki has no demo (or the server has no key yet). */
export async function getDemo(jwt: string, exerciseId: string): Promise<DemoInfo | null> {
  const response = await fetch(`${apiBaseUrl()}/api/demo?exercise=${encodeURIComponent(exerciseId)}`, {
    headers: { Authorization: `Bearer ${jwt}` },
  });
  if (response.status === 404) return null;
  const body = await readBody(response);
  if (!response.ok) throw new Error(errorMessage(body, response.status));
  const r = (body ?? {}) as Record<string, unknown>;
  if (typeof r.video_url !== 'string') return null;
  return { video_url: r.video_url, steps: Array.isArray(r.steps) ? r.steps.map(String) : [] };
}
