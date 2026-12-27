import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { ApiError, type InstitutionScope } from "./session";
import type { DraftState } from "./StudentCreate";
import { optionalFields, requiredFields } from "./StudentFields";
import { useStudentRequest } from "./studentRequest";

type Field = { id: string; name: string; type: string; active: boolean; required: boolean; options: string[]; version: number };
type Configuration = { version: number; required_standard_fields: string[]; fields: Field[] };
const endpoint = "/api/v1/students/field-configuration/";
const types = [["short_text", "Short text"], ["date", "Date"], ["number", "Number"],
  ["long_text", "Long text"], ["dropdown", "Dropdown"], ["yes_no", "Yes/No"]];

export function StudentFieldSettings({ scope, draft }: { scope: InstitutionScope; draft: RefObject<DraftState> }) {
  const { result, retry } = useStudentRequest<Configuration>(scope, endpoint);
  const [editing, setEditing] = useState<Field | "new">();
  const [deleting, setDeleting] = useState<Field>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [fieldType, setFieldType] = useState("short_text");
  const [optionsDraft, setOptionsDraft] = useState<string[]>([""]);
  const [standardDraft, setStandardDraft] = useState<string[] | null>(null);
  const pending = useRef(false);
  const inFlight = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const deleteTrigger = useRef<HTMLButtonElement>(null);
  const restoreDeleteFocus = useRef(false);
  const addOption = useRef<HTMLButtonElement>(null);
  const focusNewOption = useRef(false);
  const returnFocus = useRef(false);
  useEffect(() => () => inFlight.current?.abort(), []);
  useEffect(() => {
    if (!editing && !busy && returnFocus.current) {
      returnFocus.current = false;
      heading.current?.focus();
    }
  }, [notice, busy, editing]);
  useEffect(() => {
    const element = dialog.current;
    if (!editing || !element) return;
    if (!element.open) {
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
    }
    element.querySelector<HTMLInputElement>("#field-name")?.focus();
  }, [editing]);
  useEffect(() => {
    const element = deleteDialog.current;
    if (deleting && element) {
      if (!element.open) {
        if (typeof element.showModal === "function") element.showModal();
        else element.setAttribute("open", "");
      }
      element.querySelector<HTMLButtonElement>("[data-cancel-delete]")?.focus();
    } else if (restoreDeleteFocus.current) {
      restoreDeleteFocus.current = false;
      deleteTrigger.current?.focus();
    }
  }, [deleting]);
  useEffect(() => {
    if (focusNewOption.current && fieldType === "dropdown") {
      focusNewOption.current = false;
      dialog.current?.querySelector<HTMLInputElement>(`#field-option-${optionsDraft.length - 1}`)?.focus();
    }
  }, [optionsDraft.length, fieldType]);
  const data = result?.data;

  async function save(path: string, method: string, payload: object) {
    if (!data || pending.current || scope.signal.aborted) return false;
    pending.current = true;
    const controller = new AbortController();
    inFlight.current = controller;
    draft.current = "saving";
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await scope.request(path, { method, signal: controller.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, version: data.version }) });
      if (scope.signal.aborted || controller.signal.aborted) return false;
      draft.current = "empty";
      returnFocus.current = true;
      setNotice("Student field settings saved.");
      setEditing(undefined);
      setStandardDraft(null);
      retry();
      return true;
    } catch (failure) {
      if (scope.signal.aborted || controller.signal.aborted) return false;
      draft.current = editing || standardDraft ? "dirty" : "empty";
      if (failure instanceof ApiError && failure.status === 409) {
        setConflict(true);
        setError("These settings changed. Review and reload the latest settings before saving again.");
      } else if (failure instanceof ApiError && failure.status === 400) {
        setError("Check the field name, type and options. Names must be unique in this institution.");
      } else if (method === "DELETE") {
        setConflict(true);
        setError("Could not confirm whether the field was deleted. Reload settings to check before trying again.");
      } else setError("Could not save these settings. Check the details and try again.");
      return false;
    } finally {
      pending.current = false;
      if (inFlight.current === controller) inFlight.current = null;
      if (!scope.signal.aborted && !controller.signal.aborted) setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || conflict) return;
    const form = new FormData(event.currentTarget);
    const fieldType = String(form.get("type"));
    const options = fieldType === "dropdown" ? optionsDraft.map(value => value.trim()).filter(Boolean) : [];
    if (new Set(options).size !== options.length) {
      setError("Each dropdown option must be different.");
      return;
    }
    const payload = { name: String(form.get("name")), type: fieldType, required: form.has("required"),
      active: form.has("active"), options };
    void save(editing === "new" ? "/api/v1/students/custom-fields/" : `/api/v1/students/custom-fields/${editing.id}/`,
      editing === "new" ? "POST" : "PATCH", payload);
  }

  function close() {
    if (draft.current !== "empty" && !window.confirm("Discard your unsaved field details?")) return;
    draft.current = "empty";
    returnFocus.current = true;
    setEditing(undefined);
  }

  function reloadSettings() {
    if (draft.current !== "empty" && !window.confirm("Discard your draft and reload settings?")) return;
    draft.current = "empty";
    returnFocus.current = !!editing;
    setEditing(undefined); setStandardDraft(null); setConflict(false); setError(""); retry();
  }

  function cancelDelete() {
    restoreDeleteFocus.current = true;
    setDeleting(undefined);
  }

  function deleteField() {
    if (!deleting || busy || conflict || scope.signal.aborted) return;
    const field = deleting;
    setDeleting(undefined);
    void save(`/api/v1/students/custom-fields/${field.id}/`, "DELETE", {});
  }

  function changeStandard(name: string, checked: boolean) {
    if (!data) return;
    const current = standardDraft ?? data.required_standard_fields;
    const next = checked ? [...current, name] : current.filter(field => field !== name);
    const dirty = next.length !== data.required_standard_fields.length ||
      next.some(field => !data.required_standard_fields.includes(field));
    setStandardDraft(dirty ? next : null);
    draft.current = dirty ? "dirty" : "empty";
    setNotice("");
  }

  return <div className="records-workspace field-settings">
    <div className="field-settings-heading">
      <div><h1 ref={heading} tabIndex={-1}>Student fields</h1>
        <p>Choose the information your institution collects for new students.</p></div>
      {data && <button type="button" className="field-settings-add" disabled={busy || !!editing || conflict || !!standardDraft}
        onClick={() => { setFieldType("short_text"); setOptionsDraft([""]); setEditing("new"); }}>Add custom field</button>}
    </div>
    {!result && <p role="status">Loading student fields…</p>}
    {!!result?.error && <><p role="alert">Could not load student fields.</p><button onClick={retry}>Retry</button></>}
    {error && !editing && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {conflict && !editing && <button type="button" onClick={reloadSettings}>Reload settings</button>}
    {data && <>
      <section className="field-settings-panel" aria-labelledby="standard-fields">
        <div className="field-panel-heading"><div><h2 id="standard-fields">Standard fields</h2>
          <p>Choose which details are required when creating a student. Existing records are not affected.</p></div></div>
        <p className="field-settings-note">Legal first name, legal last name and date of birth are always required.</p>
        <table className="field-settings-table"><thead><tr><th scope="col">Field</th><th scope="col">Required for new students</th></tr></thead>
          <tbody>{requiredFields.map(field => <tr key={field.name}><th scope="row">{field.label}</th>
            <td><label className="field-required-control field-locked">
              <input type="checkbox" checked disabled aria-label={`${field.label}: always required`} />
              <span>Required</span></label></td></tr>)}
          {optionalFields.map(field => {
            const required = (standardDraft ?? data.required_standard_fields).includes(field.name);
            return <tr key={field.name}><th scope="row">{field.label}</th><td>
              <label className="field-required-control"><input type="checkbox" checked={required} disabled={busy || !!editing || conflict}
                aria-label={`${field.label}: required for new students`}
                onChange={event => changeStandard(field.name, event.target.checked)} />
                <span>{required ? "Required" : "Optional"}</span></label></td></tr>;
          })}</tbody></table>
        <div className="field-settings-actions"><p>{standardDraft ? "Unsaved changes" : "No unsaved changes"}</p>
          <button type="button" disabled={!standardDraft || busy || conflict || !!editing}
            onClick={() => void save(endpoint, "PATCH", { required_standard_fields: standardDraft })}>Save changes</button></div>
      </section>
      <section className="field-settings-panel" aria-labelledby="custom-fields"><h2 id="custom-fields">Custom fields</h2>
        <p>Deactivating a field preserves its existing answers. Reactivate it to use it again.</p>
        {!data.fields.length ? <p className="field-settings-empty">No custom fields yet. Add one to collect more details.</p> :
        <table className="field-settings-table"><thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Required for new students</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
          <tbody>{data.fields.map(field => <tr key={field.id}><td>{field.name}</td>
            <td>{types.find(([key]) => key === field.type)?.[1] ?? field.type}</td><td>{field.required ? "Yes" : "No"}</td>
            <td><span className={field.active ? "field-state field-state-active" : "field-state"}>{field.active ? "Active" : "Inactive"}</span></td><td><button disabled={busy || !!editing || conflict || !!standardDraft} aria-label={`Edit ${field.name}`}
              onClick={() => { setFieldType(field.type); setOptionsDraft(field.options.length ? [...field.options] : [""]); setEditing(field); }}>Edit field</button>{" "}
              <button type="button" aria-label={`Delete ${field.name}`} disabled={busy || !!editing || conflict || !!standardDraft}
                onClick={event => { deleteTrigger.current = event.currentTarget; setDeleting(field); }}>Delete field</button></td></tr>)}</tbody></table>}
      </section>
      {deleting && <dialog ref={deleteDialog} className="field-settings-dialog field-delete-dialog" aria-modal="true"
        aria-labelledby="field-delete-title" aria-describedby="field-delete-description"
        onCancel={event => { event.preventDefault(); cancelDelete(); }}>
        <section className="field-settings-editor">
          <h2 id="field-delete-title">Delete field?</h2>
          <div id="field-delete-description" className="field-delete-description">
            <p>Delete <strong>{deleting.name}</strong> and permanently remove its current answers from student records?</p>
            <p>This cannot be undone. Protected audit history and backups are retained.</p>
          </div>
          <div className="field-delete-actions">
            <button type="button" data-cancel-delete onClick={cancelDelete}>Cancel</button>
            <button type="button" className="field-delete-confirm" onClick={deleteField}>Delete field</button>
          </div>
        </section>
      </dialog>}
      {editing && <dialog ref={dialog} className="field-settings-dialog" aria-modal="true" aria-labelledby="field-editor-title"
        onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
      <form className="student-create field-settings-editor" onSubmit={submit} onChange={() => { draft.current = "dirty"; }}>
        <h2 id="field-editor-title">{editing === "new" ? "Add custom field" : "Edit custom field"}</h2>
        <p className="field-editor-intro">Set up the information you want to collect for this institution.</p>
        {error && <p role="alert">{error}</p>}
        {conflict && <button type="button" onClick={reloadSettings}>Reload settings</button>}
        <fieldset disabled={busy || conflict}>
          <div className="field-editor-grid">
            <div className="field-editor-input"><label htmlFor="field-name">Field name</label>
              <input id="field-name" name="name" required autoFocus defaultValue={editing === "new" ? "" : editing.name} />
              <p>Use a name staff will recognise.</p></div>
            <div className="field-editor-input"><label htmlFor="field-type">Field type</label>
              <select id="field-type" name="type" value={fieldType} aria-describedby="field-type-help"
                onChange={event => setFieldType(event.target.value)}>
                {types.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
              <p id="field-type-help">Choose the kind of answer staff will enter.</p></div>
          </div>
          {fieldType === "dropdown" && <div className="field-editor-options" role="group" aria-labelledby="field-options-heading" aria-describedby="field-options-help">
            <h3 id="field-options-heading">Dropdown options</h3>
            <p id="field-options-help">Add the choices staff can select. Leave an option blank to omit it. Removing an option keeps answers already saved.</p>
            <div className="field-option-list">{optionsDraft.map((option, index) => <div className="field-option-row" key={index}>
              <label htmlFor={`field-option-${index}`}>Option {index + 1}</label>
              <input id={`field-option-${index}`} value={option} maxLength={100} placeholder="Enter an option"
                onChange={event => setOptionsDraft(current => current.map((value, i) => i === index ? event.target.value : value))} />
              <button type="button" aria-label={`Remove option ${index + 1}`} onClick={() => {
                setOptionsDraft(current => current.filter((_, i) => i !== index));
                draft.current = "dirty";
                addOption.current?.focus();
              }}>Remove</button>
            </div>)}</div>
            {!optionsDraft.length && <p className="field-options-empty">No options yet. Add an option to offer a choice.</p>}
            <button type="button" ref={addOption} onClick={() => {
              focusNewOption.current = true;
              setOptionsDraft(current => [...current, ""]);
              draft.current = "dirty";
            }}>Add option</button>
          </div>}
          <div className="field-editor-choices">
            <label className="contact-primary"><input type="checkbox" name="required" defaultChecked={editing !== "new" && editing.required} />Required for new students</label>
            <label className="contact-primary"><input type="checkbox" name="active" defaultChecked={editing === "new" || editing.active} />Active</label>
          </div>
        </fieldset>
        <div className="create-actions field-editor-actions"><button type="submit" disabled={busy || conflict}>Save</button>
          <button type="button" className="secondary" disabled={busy} onClick={close}>Cancel</button></div>
      </form></dialog>}
    </>}
  </div>;
}
