import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import type { DraftState } from "./StudentCreate";

const fields = [
  { name: "full_name", label: "Full name", type: "text", required: true },
  { name: "relationship", label: "Relationship", type: "text", required: true },
  { name: "phone", label: "Phone number", type: "tel", required: true },
  { name: "email", label: "Email address", type: "email", required: false },
] as const;
type ContactField = typeof fields[number]["name"];
export type Contact = Record<ContactField, string> & { id: string; is_primary: boolean; version: number };
type ContactValues = Record<ContactField, string> & { is_primary: boolean };
type Removal = { id: string; removed_at: string; restore_until: string };
type RemovedContact = Removal & { full_name: string };
const maxContacts = 2;
const fullDetail = "This student already has two emergency contacts.";
const archivedDetail = "Archived student records are read-only.";
const staleDetail = "The emergency contact was changed by another user. Refresh the contact and try again.";
const deadlineFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium", timeStyle: "short",
});

export function EmergencyContacts({ scope, studentId, initialContacts, canManage, draft }: {
  scope: InstitutionScope;
  studentId: string;
  initialContacts: Contact[];
  canManage: boolean;
  draft: RefObject<DraftState>;
}) {
  const [contacts, setContacts] = useState(initialContacts);
  const [removed, setRemoved] = useState<RemovedContact[]>();
  const [archived, setArchived] = useState(false);
  const [form, setForm] = useState<{ contact?: Contact }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<{ message: string; fields?: Partial<Record<ContactField, string>> }>();
  const [conflict, setConflict] = useState<ContactValues>();
  const [latest, setLatest] = useState<Contact>();
  const [formRevision, setFormRevision] = useState(0);
  const pending = useRef<AbortController | null>(null);
  const section = useRef<HTMLHeadingElement>(null);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const removedHeading = useRef<HTMLHeadingElement>(null);
  const endpoint = `/api/v1/students/${encodeURIComponent(studentId)}/emergency-contacts/`;
  const canWrite = canManage && !archived;
  const full = contacts.length >= maxContacts;

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (draft.current !== "empty") {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      pending.current?.abort();
    };
  }, [draft]);

  useEffect(() => { if (form) formHeading.current?.focus(); }, [form]);
  useEffect(() => { if (error) feedback.current?.focus(); }, [error]);
  useEffect(() => {
    if (!removed?.length) return;
    const expires = Math.min(...removed.map(contact => Date.parse(contact.restore_until)));
    const timeout = window.setTimeout(() => setRemoved(current =>
      current?.filter(contact => Date.parse(contact.restore_until) > Date.now())), Math.max(0, expires - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [removed]);

  function closeForm() {
    draft.current = "empty";
    setForm(undefined);
    setConflict(undefined);
    setLatest(undefined);
    section.current?.focus();
  }

  function begin(contact?: Contact) {
    setForm({ contact });
    setMessage("");
    setError(undefined);
  }

  async function run<T>(path: string, init: RequestInit, done: (response: T) => void, staleDraft?: ContactValues) {
    if (pending.current || scope.signal.aborted || !canWrite) return;
    const controller = new AbortController();
    pending.current = controller;
    if (init.method && form) draft.current = "saving";
    setBusy(true);
    setError(undefined);
    setMessage("");
    try {
      const response = await scope.request<T>(endpoint + path, { ...init, signal: controller.signal });
      if (!controller.signal.aborted && !scope.signal.aborted) done(response);
    } catch (failure) {
      if (controller.signal.aborted || scope.signal.aborted) return;
      if (form) draft.current = "dirty";
      const body = failure instanceof ApiError ? failure.body as Record<string, unknown> | undefined : undefined;
      if (failure instanceof ApiError && failure.status === 400) {
        const errors: Partial<Record<ContactField, string>> = {};
        for (const { name } of fields) {
          const item = body?.[name];
          const text: unknown = Array.isArray(item) ? item[0] : item;
          if (typeof text === "string") errors[name] = text;
        }
        const primary = body?.is_primary;
        const primaryMessage = Array.isArray(primary) ? primary[0] : primary;
        setError({ message: typeof primaryMessage === "string" ? primaryMessage :
          Object.keys(errors).length ? "Check the highlighted contact fields." : "Check the contact details and try again.",
        fields: errors });
      } else if (failure instanceof ApiError && failure.status === 409 && body?.detail === archivedDetail) {
        setArchived(true);
        setRemoved(undefined);
        closeForm();
        setError({ message: archivedDetail });
      } else if (failure instanceof ApiError && failure.status === 409 && body?.detail === staleDetail && staleDraft) {
        setConflict(staleDraft);
        setLatest(undefined);
        setError({ message: "Someone else saved a newer version. Your draft is kept here. Review the latest contact before continuing." });
      } else if (failure instanceof ApiError && failure.status === 409) {
        setError({ message: body?.detail === fullDetail ? fullDetail : "This contact change conflicts with the current record." });
      } else if (failure instanceof ApiError && failure.status === 404) {
        setError({ message: "This contact is unavailable." });
      } else {
        setError({ message: init.method
          ? "Could not confirm the contact change. Reopen the student record to check before trying again."
          : "Could not load removed contacts. Try again." });
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted && !scope.signal.aborted) setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || conflict) return;
    const data = new FormData(event.currentTarget);
    const values = Object.fromEntries(fields.map(({ name }) => [name, String(data.get(name) ?? "").trim()])) as Record<ContactField, string>;
    const missing = fields.filter(({ name, required }) => required && !values[name]);
    if (missing.length) {
      setError({ message: "Check the highlighted contact fields.",
        fields: Object.fromEntries(missing.map(({ name, label }) => [name, `${label} is required.`])) });
      return;
    }
    const id = form.contact?.id;
    const current = { ...values, is_primary: data.has("is_primary") };
    const changes = id ? Object.fromEntries(Object.entries(current).filter(([key, value]) =>
      value !== form.contact?.[key as keyof ContactValues])) : current;
    void run<Contact>(id ? encodeURIComponent(id) + "/" : "", {
      method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { ...changes, version: form.contact?.version } : current),
    }, contact => {
      setContacts(previous => id ? previous.map(item => item.id === id ? contact : item) : [...previous, contact]);
      closeForm();
      setMessage("Contact saved.");
    }, current);
  }

  function reviewLatest() {
    if (!form?.contact || !conflict) return;
    void run<Contact[]>("", {}, results => {
      const updated = results.find(contact => contact.id === form.contact?.id);
      if (updated) setLatest(updated);
      else setError({ message: "This contact is unavailable. Your draft is still here." });
    });
  }

  function loadLatest() {
    if (!latest || !window.confirm("Discard your draft and load the latest contact?")) return;
    setContacts(previous => previous.map(contact => contact.id === latest.id ? latest : contact));
    setForm({ contact: latest });
    setFormRevision(value => value + 1);
    setConflict(undefined);
    setLatest(undefined);
    setError(undefined);
    draft.current = "empty";
  }

  function remove(contact: Contact) {
    if (!window.confirm("Remove this emergency contact? You can restore it within 48 hours if a slot is free.")) return;
    void run<Removal>(encodeURIComponent(contact.id) + "/remove/", { method: "POST" }, receipt => {
      setContacts(previous => previous.filter(item => item.id !== receipt.id));
      setRemoved(previous => previous && [...previous, { ...receipt, full_name: contact.full_name }]);
      section.current?.focus();
      setMessage("Contact removed. You can restore it within 48 hours if a slot is free.");
    });
  }

  function restore(contact: RemovedContact) {
    void run<Contact>(encodeURIComponent(contact.id) + "/restore/", { method: "POST" }, restored => {
      setContacts(previous => [...previous, restored]);
      setRemoved(previous => previous?.filter(item => item.id !== restored.id));
      removedHeading.current?.focus();
      setMessage("Contact restored.");
    });
  }

  function reviewRemoved() {
    void run<RemovedContact[]>("removed/", {}, results => {
      setRemoved(results.filter(contact => Date.parse(contact.restore_until) > Date.now()));
      setMessage("Removed contacts loaded.");
    });
  }

  return (
    <section className="contacts" aria-labelledby="emergency-contacts-heading">
      <h2 id="emergency-contacts-heading" tabIndex={-1} ref={section}>Emergency contacts</h2>
      <p>{contacts.length} of 2 active contacts</p>
      {error && <p role="alert" className="feedback" tabIndex={-1} ref={feedback}>{error.message}</p>}
      <p role="status" className="contact-status">{busy ? "Working on emergency contacts…" : message}</p>
      {contacts.length === 0 && <p>No emergency contacts.</p>}
      {!!contacts.length && <ul className="contact-list">
        {contacts.map(contact => (
          <li key={contact.id}>
            <h3>{contact.full_name}</h3>
            <dl>
              <dt>Relationship</dt><dd>{contact.relationship}</dd>
              <dt>Phone number</dt><dd>{contact.phone}</dd>
              {contact.email && <><dt>Email address</dt><dd>{contact.email}</dd></>}
            </dl>
            {contact.is_primary && <p>Primary contact</p>}
            {canWrite && !form && <div className="create-actions">
              <button className="secondary" disabled={busy} aria-label={`Edit ${contact.full_name}`} onClick={() => begin(contact)}>Edit</button>
              <button className="secondary" disabled={busy} aria-label={`Remove ${contact.full_name}`} onClick={() => remove(contact)}>Remove</button>
            </div>}
          </li>
        ))}
      </ul>}
      {canWrite && !form && (
        <div className="create-actions">
          <button disabled={full || busy} onClick={() => begin()}>Add emergency contact</button>
          <button className="secondary" disabled={busy} onClick={reviewRemoved}>Review removed contacts</button>
        </div>
      )}
      {canWrite && full && <p>Free a slot before adding or restoring a contact.</p>}
      {canWrite && form && (
        <>
          <h3 tabIndex={-1} ref={formHeading}>{form.contact ? "Edit emergency contact" : "Add emergency contact"}</h3>
          {conflict && <section aria-label="Latest contact version">
            <button type="button" className="secondary" disabled={busy} onClick={reviewLatest}>Review latest contact</button>
            {latest && <><h4>Latest contact version {latest.version}</h4><dl>
              {fields.filter(({ name }) => conflict[name] !== form.contact?.[name]).map(({ name, label }) =>
                <div key={name}><dt>{label}</dt><dd>Your draft: {conflict[name] || "Blank"}</dd><dd>Latest saved: {latest[name] || "Blank"}</dd></div>)}
              {conflict.is_primary !== form.contact?.is_primary && <div><dt>Primary contact</dt>
                <dd>Your draft: {conflict.is_primary ? "Yes" : "No"}</dd><dd>Latest saved: {latest.is_primary ? "Yes" : "No"}</dd></div>}
            </dl><button type="button" disabled={busy} onClick={loadLatest}>Load latest contact</button></>}
          </section>}
          <form key={formRevision} className="student-create" noValidate autoComplete="off" onSubmit={save}
            onChange={() => { if (!pending.current) draft.current = "dirty"; }}>
            <fieldset disabled={busy || !!conflict}>
              <legend>Contact details</legend>
              {fields.map(({ name, label, type, required }) => {
                const message = error?.fields?.[name];
                return <div className="create-field" key={name}>
                  <label htmlFor={`contact-${name}`}>{label}</label>
                  <input id={`contact-${name}`} name={name} type={type} required={required} defaultValue={form.contact?.[name]}
                    aria-invalid={message ? true : undefined} aria-describedby={message ? `contact-${name}-error` : undefined} />
                  {message && <p id={`contact-${name}-error`} className="feedback">{message}</p>}
                </div>;
              })}
              <label className="contact-primary"><input type="checkbox" name="is_primary" defaultChecked={form.contact?.is_primary} /> Primary contact</label>
            </fieldset>
            <div className="create-actions">
              <button type="submit" disabled={busy || !!conflict}>Save contact</button>
              <button type="button" className="secondary" disabled={busy} onClick={() => {
                if (draft.current === "empty" || window.confirm("Discard your unsaved contact details?")) {
                  closeForm();
                  setError(undefined);
                }
              }}>Cancel contact changes</button>
            </div>
          </form>
        </>
      )}
      {canWrite && !form && removed && (
        <div className="removed-contacts">
          <h3 ref={removedHeading} tabIndex={-1}>Removed contacts</h3>
          {removed.length === 0 ? <p>No contacts available to restore.</p> : (
            <ul className="contact-list">{removed.map(contact => (
              <li key={contact.id}>
                <h4>{contact.full_name}</h4>
                <p>Restore by <time dateTime={contact.restore_until}>{deadlineFormat.format(new Date(contact.restore_until))}</time>.</p>
                <button className="secondary" disabled={full || busy} aria-label={`Restore ${contact.full_name}`}
                  onClick={() => restore(contact)}>Restore</button>
              </li>
            ))}</ul>
          )}
        </div>
      )}
    </section>
  );
}
