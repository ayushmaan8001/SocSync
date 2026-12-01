'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, dateLabel, queryString, roleLabel, societyPath, type User } from '../lib/api';

type Person = {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  phoneNumber?: string | null;
  status: 'active' | 'suspended' | 'ended';
  role: string;
  unitId?: string | null;
  unitLabel?: string | null;
  passwordSetupRequired?: boolean;
};
type Role = { code: string; name: string };
type Unit = { id: string; label: string };
type PeoplePage = { items: Person[]; total: number; limit: number; offset: number };
type Activity = { id: string; action: string; createdAt: string; subjectId?: string; actorLabel?: string };
type SetupLink = { setupToken: string; expiresAt: string; name: string };
type Notice = { kind: 'success' | 'error'; message: string };

const activityLabels: Record<string, string> = {
  'people.created': 'Account created',
  'people.updated': 'Role or unit updated',
  'people.suspended': 'Society access suspended',
  'people.reactivated': 'Society access restored',
  'people.ended': 'Society access removed',
  'people.setup_link_issued': 'Password setup link issued',
  'people.password_set': 'Password setup completed',
};

export function PeopleAccess({ user, units }: { user: User; units: Unit[] }) {
  const client = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [editor, setEditor] = useState<Person | 'new' | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [setupLink, setSetupLink] = useState<SetupLink | null>(null);
  const [copied, setCopied] = useState(false);
  const queryKey = ['society', user.society.id, 'people'];
  const people = useQuery({ queryKey: [...queryKey, offset], queryFn: () => api.get<PeoplePage>(societyPath(user, `people${queryString({ limit: 20, offset })}`)) });
  const roles = useQuery({ queryKey: [...queryKey, 'roles'], queryFn: () => api.get<{ items: Role[] }>(societyPath(user, 'people/roles')) });
  const activity = useQuery({ queryKey: [...queryKey, 'activity'], queryFn: () => api.get<{ items: Activity[] }>(societyPath(user, 'people/activity')) });
  const linkUrl = setupLink ? `${window.location.origin}/#setup=${encodeURIComponent(setupLink.setupToken)}` : '';

  async function run<T>(action: () => Promise<T>, success: string): Promise<T | null> {
    setPending(true); setNotice(null); setSetupLink(null); setCopied(false);
    try {
      const result = await action();
      await client.invalidateQueries({ queryKey });
      await client.invalidateQueries({ queryKey: ['society', user.society.id], predicate: query => query.queryKey.includes('structure') });
      setNotice({ kind: 'success', message: success });
      return result;
    } catch (error) {
      setNotice({ kind: 'error', message: error instanceof Error ? error.message : 'The change could not be saved. Please try again.' });
      return null;
    } finally { setPending(false); }
  }

  async function changeAccess(person: Person, status: Person['status']) {
    const messages = {
      suspended: `Suspend access for ${person.displayName}? They will be signed out and unable to log in until reactivated.`,
      active: `Reactivate access for ${person.displayName}? They will need to sign in again.`,
      ended: `Remove ${person.displayName}'s access to this society? Their previous complaints, financial records and ownership or occupancy history will be retained. This action cannot be undone here.`,
    };
    if (!window.confirm(messages[status])) return;
    const result = await run(() => api.post(societyPath(user, `people/${person.id}/access`), { status }), status === 'ended' ? 'Society access removed. Historical records have been retained.' : status === 'active' ? 'Society access restored.' : 'Society access suspended. Existing sessions have been revoked.');
    if (result !== null) setEditor(null);
  }

  async function issueSetup(person: Person) {
    if (!window.confirm(`Issue a new password setup link for ${person.displayName}? Previous links and sessions will stop working. They must set a password before signing in again.`)) return;
    const result = await run(() => api.post<Omit<SetupLink, 'name'>>(societyPath(user, `people/${person.id}/setup-link`)), 'A new one-time password setup link is ready.');
    if (result) setSetupLink({ ...result, name: person.displayName });
  }

  async function save(values: { displayName: string; email: string; phoneNumber?: string; role: string; unitId?: string }) {
    if (editor === 'new') {
      const result = await run(() => api.post<{ person: Person; setupToken: string; expiresAt: string }>(societyPath(user, 'people'), values, true), 'Account created. Share the setup link with the intended person.');
      if (result) { setEditor(null); setSetupLink({ setupToken: result.setupToken, expiresAt: result.expiresAt, name: values.displayName }); }
    } else if (editor) {
      const result = await run(() => api.patch(societyPath(user, `people/${editor.id}`), { role: values.role, ...(values.unitId ? { unitId: values.unitId } : {}) }), 'Access assignment updated. The person must sign in again.');
      if (result !== null) setEditor(null);
    }
  }

  return <div className="people-access">
    <div className="page-heading"><div><span className="eyebrow">SOCIETY ADMINISTRATION</span><h1>People &amp; access</h1><p>Give the right people access to {user.society.name}.</p></div><button className="button button-primary" disabled={pending || roles.isPending || roles.isError} onClick={() => { setEditor('new'); setNotice(null); setSetupLink(null); }}>Add person</button></div>
    <div className="people-policy-note"><strong>Accounts follow people. Records stay with the society.</strong><p>Manage residents and staff here. Family members remain in Household. Removing access preserves past records; property ownership is managed separately.</p></div>
    {notice && <div className={`people-notice people-notice-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.message}</div>}
    {setupLink && <section className="panel people-setup-panel" aria-label="Password setup link"><div className="panel-head"><div><h2>Set up access for {setupLink.name}</h2><p>This link works once and expires {dateLabel(setupLink.expiresAt, true)}.</p></div><button className="button button-ghost" onClick={() => setSetupLink(null)}>Dismiss link</button></div><label className="field" htmlFor="people-setup-link"><span>Setup link</span><input id="people-setup-link" className="input" value={linkUrl} readOnly onFocus={event => event.target.select()}/></label><div className="people-link-actions"><button className="button button-secondary" onClick={async () => { try { await navigator.clipboard.writeText(linkUrl); setCopied(true); } catch { setNotice({ kind: 'error', message: 'Could not copy automatically. Select and copy the setup link above.' }); } }}>{copied ? 'Link copied' : 'Copy setup link'}</button><span role="status">{copied ? 'Copied to clipboard.' : 'Share privately with this person.'}</span></div><p className="people-help">Local demonstration: no email or SMS has been sent. The recipient opens the link and chooses their own password. Treat this link like a password; it is shown only in this panel.</p></section>}
    {editor && <PersonEditor key={editor === 'new' ? 'new' : editor.id} person={editor === 'new' ? undefined : editor} roles={roles.data?.items ?? []} units={units} pending={pending} onCancel={() => setEditor(null)} onSave={save}/>}
    <section className="panel"><div className="panel-head"><div><h2>Society directory</h2><p>{people.data ? `${people.data.total} ${people.data.total === 1 ? 'account' : 'accounts'} in this society` : 'Residents, operational staff and account access'}</p></div><button className="button button-secondary" disabled={people.isFetching || pending} onClick={() => { void people.refetch(); void activity.refetch(); void roles.refetch(); }}>Refresh</button></div>
      {(people.isError || roles.isError) && <p className="inline-error" role="alert">{people.error?.message ?? roles.error?.message ?? 'Could not load accounts.'} Use Refresh to try again.</p>}
      {people.isPending ? <p className="people-help" role="status">Loading society accounts…</p> : !people.data?.items.length ? <div className="empty"><strong>No accounts to show</strong><p>Add a person to give them access to this society.</p></div> : <div className="table-scroll"><table className="people-table"><thead><tr><th>Person</th><th>Role &amp; unit</th><th>Access</th><th>Actions</th></tr></thead><tbody>{people.data.items.map(person => {
        const protectedAccount = person.role === 'manager' || person.userId === user.id;
        const removed = person.status === 'ended';
        const roleName = roles.data?.items.find(role => role.code === person.role)?.name ?? roleLabel([person.role]);
        return <tr key={person.id}><td><div className="table-title"><strong>{person.displayName}</strong><small>{person.email}</small>{person.phoneNumber && <small>{person.phoneNumber}</small>}</div></td><td><div className="table-title"><strong>{roleName}</strong><small>{person.unitLabel ?? units.find(unit => unit.id === person.unitId)?.label ?? 'No unit assignment'}</small></div></td><td><span className={`badge badge-${person.status === 'active' ? 'green' : person.status === 'suspended' ? 'amber' : 'neutral'}`}><span className="badge-dot"/>{person.status === 'ended' ? 'Removed' : person.status === 'suspended' ? 'Suspended' : 'Active'}</span>{person.passwordSetupRequired && <small className="people-setup-pending">Password setup pending</small>}</td><td>{protectedAccount ? <span className="people-protected">Protected manager account</span> : removed ? <span className="people-protected">Historical records retained</span> : <div className="people-row-actions"><button className="button button-secondary" disabled={pending || person.role === 'owner'} title={person.role === 'owner' ? 'Owner assignments are protected. Changing ownership requires a separate process.' : undefined} onClick={() => { setEditor(person); setSetupLink(null); setNotice(null); }}>Edit access</button><button className="button button-secondary" disabled={pending || person.status !== 'active'} onClick={() => void issueSetup(person)}>Set password</button><button className="button button-secondary" disabled={pending} onClick={() => void changeAccess(person, person.status === 'suspended' ? 'active' : 'suspended')}>{person.status === 'suspended' ? 'Reactivate' : 'Suspend'}</button><button className="button button-danger" disabled={pending} onClick={() => void changeAccess(person, 'ended')}>Remove access</button>{person.role === 'owner' && <small>Ownership assignment is protected.</small>}</div>}</td></tr>;
      })}</tbody></table></div>}
      {people.data && (people.data.total > 20 || offset > 0) && <div className="pager"><button className="button button-secondary" disabled={offset === 0 || pending} onClick={() => setOffset(Math.max(0, offset - 20))}>Previous</button><span>Page {Math.floor(offset / 20) + 1} of {Math.max(1, Math.ceil(people.data.total / 20))}</span><button className="button button-secondary" disabled={offset + 20 >= people.data.total || pending} onClick={() => setOffset(offset + 20)}>Next</button></div>}
    </section>
    <section className="panel"><div className="panel-head"><div><h2>Access activity</h2><p>Recent account changes recorded by the society.</p></div></div>{activity.isPending ? <p className="people-help" role="status">Loading activity…</p> : activity.isError ? <p className="inline-error" role="alert">Could not load access activity. Use Refresh to try again.</p> : activity.data?.items.length ? <ol className="people-activity">{activity.data.items.map(item => <li key={item.id}><span className="people-activity-dot"/><div><strong>{activityLabels[item.action] ?? item.action.replaceAll(/[_.]/g, ' ')}</strong><p>{item.actorLabel ?? 'Society administrator'}{item.subjectId ? ` · Account ${item.subjectId.slice(0, 8)}` : ''}</p></div><time dateTime={item.createdAt}>{dateLabel(item.createdAt, true)}</time></li>)}</ol> : <div className="empty"><strong>No account changes yet</strong><p>Account creation and access changes will appear here.</p></div>}</section>
  </div>;
}

function PersonEditor({ person, roles, units, pending, onCancel, onSave }: {
  person: Person | undefined; roles: Role[]; units: Unit[]; pending: boolean; onCancel: () => void;
  onSave: (values: { displayName: string; email: string; phoneNumber?: string; role: string; unitId?: string }) => Promise<void>;
}) {
  const [role, setRole] = useState(person?.role ?? 'tenant');
  const needsUnit = role === 'owner' || role === 'tenant';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    await onSave({ displayName: person?.displayName ?? String(values.get('displayName')).trim(), email: person?.email ?? String(values.get('email')).trim(), ...(values.get('phoneNumber') ? { phoneNumber: String(values.get('phoneNumber')).trim() } : {}), role, ...(needsUnit && values.get('unitId') ? { unitId: String(values.get('unitId')) } : {}) });
  }
  return <section className="panel"><div className="panel-head"><div><h2>{person ? `Edit access for ${person.displayName}` : 'Add a person'}</h2><p>{person ? 'Update operational access. Changing roles signs out existing sessions.' : 'Create their account, then share a one-time link to set their password.'}</p></div></div><form className="form-grid" onSubmit={submit}>
    {!person && <div className="form-grid form-grid-two"><label className="field" htmlFor="person-name"><span>Full name</span><input id="person-name" name="displayName" className="input" autoComplete="name" maxLength={160} required/></label><label className="field" htmlFor="person-email"><span>Email address</span><input id="person-email" name="email" className="input" type="email" autoComplete="email" maxLength={254} required/></label><label className="field" htmlFor="person-phone"><span>Phone number</span><input id="person-phone" name="phoneNumber" className="input" type="tel" autoComplete="tel" maxLength={32}/><small>Optional</small></label></div>}
    <div className="form-grid form-grid-two"><label className="field" htmlFor="person-role"><span>Role</span><select id="person-role" name="role" className="input select" value={role} required onChange={event => setRole(event.target.value)}>{roles.filter(item => !person || item.code !== 'owner').map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>{needsUnit && <label className="field" htmlFor="person-unit"><span>Unit</span><select id="person-unit" name="unitId" className="input select" defaultValue={person?.unitId ?? ''} required><option value="">Select a unit</option>{units.map(unit => <option key={unit.id} value={unit.id}>{unit.label}</option>)}</select></label>}</div>
    {needsUnit && !units.length && <p className="inline-error" role="alert">Create a unit under Society structure before adding a resident.</p>}
    <p className="people-help">Manager accounts and family members are managed separately. Account access changes do not transfer property ownership.</p><div className="form-actions"><button type="button" className="button button-secondary" disabled={pending} onClick={onCancel}>Cancel</button><button type="submit" className="button button-primary" disabled={pending || roles.length === 0 || (needsUnit && units.length === 0)}>{pending ? 'Saving…' : person ? 'Save access' : 'Create account'}</button></div>
  </form></section>;
}
