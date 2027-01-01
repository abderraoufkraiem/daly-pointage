import { storage } from '../database/storage';
import type { AppUser, PublicUser, UserRole } from '../types';

const SESSION_KEY = 'daly-pointage-session';
const ITERATIONS = 210000;
export const MIN_PASSWORD_LENGTH = 6;

const toHex = (buf: ArrayBuffer | Uint8Array) => Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map(h => parseInt(h, 16)));

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: ITERATIONS }, key, 256);
  return toHex(bits);
}
async function makeCredentials(password: string) { const salt = toHex(crypto.getRandomValues(new Uint8Array(16))); return { salt, passwordHash: await hashPassword(password, salt) }; }
const equalConstantTime = (a: string, b: string) => { if (a.length !== b.length) return false; let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i); return diff === 0; };

export const toPublic = ({ passwordHash: _h, salt: _s, ...u }: AppUser): PublicUser => u;
const normalize = (username: string) => username.trim().toLowerCase();

function validate(username: string, password?: string) {
  if (!/^[a-z0-9._-]{3,32}$/.test(normalize(username))) throw new Error("Nom d'utilisateur invalide : 3 à 32 caractères (lettres, chiffres, . _ -).");
  if (password !== undefined && password.length < MIN_PASSWORD_LENGTH) throw new Error(`Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`);
}
async function ensureUnique(username: string, exceptId?: string) {
  if ((await storage.allUsers()).some(u => u.username === normalize(username) && u.id !== exceptId)) throw new Error("Ce nom d'utilisateur existe déjà.");
}
/** At least one active administrator must always remain, otherwise nobody could manage accounts. */
async function ensureAdminRemains(changedId: string, next: { role: UserRole; active: boolean } | null) {
  const admins = (await storage.allUsers()).filter(u => u.role === 'admin' && u.active);
  const remaining = admins.filter(u => u.id !== changedId).length + (next && next.role === 'admin' && next.active ? 1 : 0);
  if (remaining === 0) throw new Error('Il doit rester au moins un administrateur actif.');
}

export async function hasUsers() { return (await storage.allUsers()).length > 0; }
export async function listUsers(): Promise<PublicUser[]> { return (await storage.allUsers()).map(toPublic).sort((a, b) => a.username.localeCompare(b.username)); }

export async function createUser(input: { username: string; displayName: string; password: string; role: UserRole; active?: boolean }): Promise<PublicUser> {
  validate(input.username, input.password); await ensureUnique(input.username);
  const now = new Date().toISOString();
  const user: AppUser = { id: crypto.randomUUID(), username: normalize(input.username), displayName: input.displayName.trim() || input.username.trim(), role: input.role, active: input.active ?? true, ...(await makeCredentials(input.password)), createdAt: now, updatedAt: now };
  await storage.putUser(user);
  return toPublic(user);
}

/** First launch: creates the administrator and gives them the pointages recorded before accounts existed. */
export async function createFirstAdmin(username: string, displayName: string, password: string) {
  if (await hasUsers()) throw new Error('Un administrateur existe déjà.');
  const admin = await createUser({ username, displayName, password, role: 'admin' });
  await storage.claimOrphanRecords(admin.id);
  setSession(admin.id);
  return admin;
}

export async function updateUser(id: string, changes: { username?: string; displayName?: string; role?: UserRole; active?: boolean; password?: string }): Promise<PublicUser> {
  const user = (await storage.allUsers()).find(u => u.id === id); if (!user) throw new Error('Utilisateur introuvable.');
  const username = changes.username ?? user.username;
  validate(username, changes.password || undefined); await ensureUnique(username, id);
  const next = { role: changes.role ?? user.role, active: changes.active ?? user.active };
  await ensureAdminRemains(id, next);
  const updated: AppUser = { ...user, ...next, username: normalize(username), displayName: (changes.displayName ?? user.displayName).trim() || normalize(username), updatedAt: new Date().toISOString(), ...(changes.password ? await makeCredentials(changes.password) : {}) };
  await storage.putUser(updated);
  return toPublic(updated);
}

export async function deleteUser(id: string) { await ensureAdminRemains(id, null); await storage.deleteUser(id); }

export async function login(username: string, password: string): Promise<PublicUser> {
  const user = (await storage.allUsers()).find(u => u.username === normalize(username));
  // Hash even when the user is unknown so response time does not reveal which usernames exist.
  const hash = await hashPassword(password, user?.salt ?? '00'.repeat(16));
  if (!user || !equalConstantTime(hash, user.passwordHash)) throw new Error("Nom d'utilisateur ou mot de passe incorrect.");
  if (!user.active) throw new Error("Ce compte est désactivé. Contactez l'administrateur.");
  setSession(user.id);
  return toPublic(user);
}

export async function currentUser(): Promise<PublicUser | null> {
  const id = localStorage.getItem(SESSION_KEY); if (!id) return null;
  const user = (await storage.allUsers()).find(u => u.id === id);
  if (!user || !user.active) { logout(); return null; }
  return toPublic(user);
}
function setSession(id: string) { localStorage.setItem(SESSION_KEY, id); }
export function logout() { localStorage.removeItem(SESSION_KEY); }
