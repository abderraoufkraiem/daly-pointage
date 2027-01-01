import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Check, KeyRound, Pencil, Plus, ShieldCheck, Trash2, UserX, X } from 'lucide-react';
import { createFirstAdmin, createUser, deleteUser, listUsers, login, MIN_PASSWORD_LENGTH, updateUser } from '../services/auth';
import type { PublicUser, UserRole } from '../types';
import { DpLogo } from './icons';

const errorText = (e: unknown, fallback: string) => e instanceof Error ? e.message : fallback;

function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }

/** Login screen, or administrator creation on first launch. */
export function AuthScreen({ firstRun, onAuthenticated }: { firstRun: boolean; onAuthenticated: (u: PublicUser) => void }) {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (firstRun && password !== confirm) { setError('Les mots de passe ne correspondent pas.'); return; }
    setBusy(true);
    try { onAuthenticated(firstRun ? await createFirstAdmin(username, displayName, password) : await login(username, password)); }
    catch (err) { setError(errorText(err, 'Connexion impossible.')); }
    finally { setBusy(false); }
  }

  return <div className="auth-page"><form className="auth-card" onSubmit={submit}>
    <div className="auth-brand"><div className="brand-mark"><DpLogo size={28} /></div><div><strong>Daly Pointage</strong><small>GESTION DU TEMPS</small></div></div>
    <h2>{firstRun ? 'Créer le compte administrateur' : 'Connexion'}</h2>
    <p className="muted">{firstRun ? "Premier démarrage : ce compte pourra créer et gérer les autres utilisateurs. Les pointages déjà présents sur l'appareil lui seront attribués." : 'Identifiez-vous pour accéder à vos pointages.'}</p>
    <Field label="Nom d'utilisateur"><input autoFocus autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required /></Field>
    {firstRun && <Field label="Nom affiché"><input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Facultatif" /></Field>}
    <Field label="Mot de passe"><input type="password" autoComplete={firstRun ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={firstRun ? MIN_PASSWORD_LENGTH : undefined} /></Field>
    {firstRun && <Field label="Confirmer le mot de passe"><input type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required /></Field>}
    {error && <div className="form-error">{error}</div>}
    <button className="primary-btn" type="submit" disabled={busy || !username || !password}>{firstRun ? <><ShieldCheck size={16} /> Créer et se connecter</> : 'Se connecter'}</button>
  </form></div>;
}

type Draft = { id?: string; username: string; displayName: string; password: string; role: UserRole; active: boolean };
const emptyDraft: Draft = { username: '', displayName: '', password: '', role: 'user', active: true };

/** Administrator-only user management: create, edit, delete, and control access. */
export function UsersAdmin({ currentUser, notify, onCurrentUserChanged }: { currentUser: PublicUser; notify: (s: string) => void; onCurrentUserChanged: (u: PublicUser) => void }) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const reload = () => listUsers().then(setUsers);
  useEffect(() => { reload(); }, []);

  if (currentUser.role !== 'admin') return <section className="panel"><p className="empty">Accès réservé à l'administrateur.</p></section>;

  async function save(e: FormEvent) {
    e.preventDefault(); if (!draft) return; setError('');
    try {
      if (draft.id) {
        const u = await updateUser(draft.id, { username: draft.username, displayName: draft.displayName, role: draft.role, active: draft.active, password: draft.password || undefined });
        if (u.id === currentUser.id) onCurrentUserChanged(u);
        notify('Utilisateur modifié.');
      } else { await createUser(draft); notify('Utilisateur créé.'); }
      setDraft(null); await reload();
    } catch (err) { setError(errorText(err, 'Enregistrement impossible.')); }
  }
  async function toggleAccess(u: PublicUser) {
    try { await updateUser(u.id, { active: !u.active }); notify(u.active ? 'Accès désactivé.' : 'Accès réactivé.'); await reload(); }
    catch (err) { notify(errorText(err, 'Modification impossible.')); }
  }
  async function remove(u: PublicUser) {
    if (!window.confirm(`Supprimer l'utilisateur « ${u.username} » et tous ses pointages ? Cette action est irréversible.`)) return;
    try { await deleteUser(u.id); notify('Utilisateur supprimé.'); await reload(); }
    catch (err) { notify(errorText(err, 'Suppression impossible.')); }
  }
  const self = draft?.id === currentUser.id;

  return <>
    <section className="panel">
      <div className="panel-heading"><div><h3>Utilisateurs</h3><p>{users.length} compte(s) sur cet appareil</p></div><button className="primary-btn" onClick={() => { setDraft({ ...emptyDraft }); setError(''); }}><Plus size={16} /> Nouvel utilisateur</button></div>
      <div className="table-wrap"><table><thead><tr><th>Nom d'utilisateur</th><th>Nom affiché</th><th>Rôle</th><th>Accès</th><th>Créé le</th><th>Actions</th></tr></thead><tbody>
        {users.map(u => <tr key={u.id}>
          <td><strong>{u.username}</strong>{u.id === currentUser.id && <span className="you-tag">vous</span>}</td>
          <td>{u.displayName}</td>
          <td><span className={`role-tag ${u.role}`}>{u.role === 'admin' ? 'Administrateur' : 'Utilisateur'}</span></td>
          <td><span className={`access-tag ${u.active ? 'on' : 'off'}`}>{u.active ? 'Autorisé' : 'Bloqué'}</span></td>
          <td>{new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(u.createdAt))}</td>
          <td><div className="row-actions">
            <button className="icon-btn" title="Modifier" onClick={() => { setDraft({ id: u.id, username: u.username, displayName: u.displayName, password: '', role: u.role, active: u.active }); setError(''); }}><Pencil size={15} /></button>
            {u.id !== currentUser.id && <button className="icon-btn" title={u.active ? "Bloquer l'accès" : "Autoriser l'accès"} onClick={() => toggleAccess(u)}>{u.active ? <UserX size={15} /> : <Check size={15} />}</button>}
            {u.id !== currentUser.id && <button className="icon-btn danger-icon" title="Supprimer" onClick={() => remove(u)}><Trash2 size={15} /></button>}
          </div></td>
        </tr>)}
      </tbody></table></div>
    </section>
    {draft && <section className="panel">
      <div className="panel-heading"><div><h3>{draft.id ? `Modifier « ${users.find(u => u.id === draft.id)?.username ?? ''} »` : 'Nouvel utilisateur'}</h3><p>{draft.id ? 'Laissez le mot de passe vide pour le conserver.' : `Mot de passe : ${MIN_PASSWORD_LENGTH} caractères minimum.`}</p></div><button className="icon-btn" title="Fermer" onClick={() => setDraft(null)}><X size={16} /></button></div>
      <form onSubmit={save}>
        <div className="form-grid">
          <Field label="Nom d'utilisateur"><input autoComplete="off" value={draft.username} onChange={e => setDraft({ ...draft, username: e.target.value })} required /></Field>
          <Field label="Nom affiché"><input value={draft.displayName} onChange={e => setDraft({ ...draft, displayName: e.target.value })} placeholder="Facultatif" /></Field>
          <Field label={draft.id ? 'Nouveau mot de passe' : 'Mot de passe'}><input type="password" autoComplete="new-password" value={draft.password} onChange={e => setDraft({ ...draft, password: e.target.value })} required={!draft.id} /></Field>
          <Field label="Rôle"><select value={draft.role} disabled={self} onChange={e => setDraft({ ...draft, role: e.target.value as UserRole })}><option value="user">Utilisateur</option><option value="admin">Administrateur</option></select></Field>
        </div>
        <label className="toggle-row"><span><strong>Accès à l'application</strong><small>{self ? 'Vous ne pouvez pas bloquer votre propre compte.' : "Un compte bloqué ne peut plus se connecter ; ses pointages sont conservés."}</small></span><input type="checkbox" checked={draft.active} disabled={self} onChange={e => setDraft({ ...draft, active: e.target.checked })} /></label>
        {error && <div className="form-error">{error}</div>}
        <div className="settings-actions"><button className="primary-btn" type="submit"><KeyRound size={16} /> {draft.id ? 'Enregistrer' : "Créer l'utilisateur"}</button><button className="secondary-btn" type="button" onClick={() => setDraft(null)}>Annuler</button></div>
      </form>
    </section>}
  </>;
}
