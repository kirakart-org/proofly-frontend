import { useMemo, useState } from "react";
import { ArrowDownUp, Database, Download, Play, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { builderApi } from "../../../lib/builder/builder-api";
import type { BuilderEnvironment, BuilderProject, DatabaseRow, SQLResult } from "../../../lib/builder/types";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";

type DbTab = "data" | "sql" | "schema" | "migrations" | "backups" | "settings";

export function BuilderDatabasePanel({
  project,
  ownerId,
  onProjectChange,
  notify,
}: {
  project: BuilderProject;
  ownerId: string;
  onProjectChange: () => Promise<void>;
  notify: (message: string, type?: "success" | "error" | "info") => void;
}) {
  const [environment, setEnvironment] = useState<BuilderEnvironment>("development");
  const [tab, setTab] = useState<DbTab>("data");
  const [tableName, setTableName] = useState(project.database.development[0]?.name ?? "");
  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [selectedRow, setSelectedRow] = useState<DatabaseRow | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [sql, setSql] = useState("SELECT * FROM bookings;");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<SQLResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pageSize = 10;

  const tables = project.database[environment];
  const table = tables.find((item) => item.name === tableName) ?? tables[0];
  const rows = useMemo(() => {
    if (!table) return [];
    const query = search.trim().toLowerCase();
    const filtered = table.rows.filter((row) => !query || Object.values(row).some((value) => String(value ?? "").toLowerCase().includes(query)));
    if (sortColumn) filtered.sort((a, b) => String(a[sortColumn] ?? "").localeCompare(String(b[sortColumn] ?? ""), undefined, { numeric: true }) * (sortAsc ? 1 : -1));
    return filtered;
  }, [table, search, sortColumn, sortAsc]);
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  const runAction = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setError("");
    try { await action(); await onProjectChange(); notify(success, "success"); }
    catch (reason) { const message = reason instanceof Error ? reason.message : "Database operation failed."; setError(message); notify(message, "error"); }
    finally { setBusy(false); }
  };

  const showAdd = () => {
    setSelectedRow(null);
    setFormValues(Object.fromEntries((table?.columns ?? []).filter((column) => column.name !== "id").map((column) => [column.name, ""])));
    setModal("add");
  };

  const showEdit = (row: DatabaseRow) => {
    setSelectedRow(row);
    setFormValues(Object.fromEntries((table?.columns ?? []).filter((column) => column.name !== "id").map((column) => [column.name, String(row[column.name] ?? "")])));
    setModal("edit");
  };

  const saveRow = async () => {
    if (!table) return;
    const values: Record<string, string | number | boolean | null> = {};
    for (const column of table.columns) {
      if (column.name === "id") continue;
      const value = formValues[column.name] ?? "";
      values[column.name] = value === "" ? null : column.type === "number" ? Number(value) : column.type === "boolean" ? value === "true" : value;
      if (column.type === "number" && value !== "" && !Number.isFinite(Number(value))) {
        setError(`${column.name} must be a number.`);
        return;
      }
    }
    await runAction(
      () => modal === "edit" && selectedRow
        ? builderApi.updateRow(ownerId, project.id, environment, table.name, selectedRow.id, values)
        : builderApi.createRow(ownerId, project.id, environment, table.name, values),
      modal === "edit" ? "Database row updated." : "Database row added.",
    );
    setModal(null);
  };

  const execute = async () => {
    setBusy(true);
    setError("");
    try {
      setResult(await builderApi.executeSQL(ownerId, project.id, environment, sql));
      await onProjectChange();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "SQL could not be executed.");
      setResult(null);
    } finally { setBusy(false); }
  };

  const ask = async () => {
    if (!question.trim()) return;
    setBusy(true);
    setError("");
    try { setResult(await builderApi.askDatabase(ownerId, project.id, environment, question)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not answer that query."); }
    finally { setBusy(false); }
  };

  return (
    <section className="builder-database-panel">
      <header className="builder-panel-heading builder-db-header">
        <div><span className="builder-panel-icon"><Database size={17} /></span><div><h2>Database</h2><p>Browse and manage this project’s mock data.</p></div></div>
        <label className="builder-environment-select">Environment
          <select value={environment} onChange={(event) => { setEnvironment(event.target.value as BuilderEnvironment); setPage(1); }}>
            <option value="development">Development</option><option value="production">Live / Production</option>
          </select>
        </label>
      </header>
      <nav className="builder-subtabs" aria-label="Database tools">
        {([["data", "Data"], ["sql", "SQL & Ask"], ["schema", "Schema"], ["migrations", "Migrations"], ["backups", "Backups"], ["settings", "Settings"]] as const).map(([id, label]) => <button key={id} type="button" className={tab === id ? "is-active" : ""} onClick={() => setTab(id)}>{label}</button>)}
      </nav>

      {tab === "data" && (
        <div className="builder-db-content">
          <div className="builder-db-table-sidebar">
            <strong>Tables <span>{tables.length}</span></strong>
            {tables.map((item) => <button key={item.name} type="button" className={table?.name === item.name ? "is-active" : ""} onClick={() => { setTableName(item.name); setPage(1); }}>{item.name}<small>{item.rows.length} rows</small></button>)}
          </div>
          <div className="builder-db-table-view">
            <div className="builder-db-table-toolbar"><div><h3>{table?.name ?? "No tables"}</h3><span>{rows.length} rows</span></div><div><label className="builder-project-search"><Search size={14} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search rows..." /></label><Button size="sm" variant="accent" onClick={showAdd} disabled={!table}><Plus size={14} /> Add row</Button></div></div>
            {table ? (
              <>
                <div className="builder-db-grid-wrap"><table className="builder-data-table"><thead><tr>{table.columns.map((column) => <th key={column.name}><button type="button" onClick={() => { setSortAsc(sortColumn === column.name ? !sortAsc : true); setSortColumn(column.name); }}>{column.name}<ArrowDownUp size={12} /></button></th>)}<th>Actions</th></tr></thead>
                  <tbody>{pageRows.map((row) => <tr key={row.id}>{table.columns.map((column) => <td key={column.name}>{String(row[column.name] ?? "—")}</td>)}<td><button type="button" onClick={() => showEdit(row)}>Edit</button><button type="button" className="is-danger" onClick={() => { if (window.confirm(`Delete row ${row.id}?`)) void runAction(() => builderApi.deleteRow(ownerId, project.id, environment, table.name, row.id), "Database row deleted."); }}><Trash2 size={13} /></button></td></tr>)}
                    {!pageRows.length && <tr><td className="builder-table-empty" colSpan={table.columns.length + 1}>No rows match the search.</td></tr>}</tbody></table></div>
                <div className="builder-db-pagination"><span>Page {page} of {Math.max(1, Math.ceil(rows.length / pageSize))}</span><div><Button size="sm" variant="outline" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1}>Previous</Button><Button size="sm" variant="outline" onClick={() => setPage((value) => Math.min(Math.ceil(rows.length / pageSize), value + 1))} disabled={page >= Math.ceil(rows.length / pageSize)}>Next</Button></div></div>
              </>
            ) : <p className="builder-empty-editor">No tables are available in this environment.</p>}
          </div>
        </div>
      )}

      {tab === "sql" && (
        <div className="builder-db-query-view">
          <div className="builder-db-query-card"><div className="builder-db-query-title"><h3>Run mock SQL</h3><span>SELECT · INSERT · UPDATE · DELETE</span></div><Textarea value={sql} onChange={(event) => setSql(event.target.value)} rows={5} aria-label="SQL query" /><div className="builder-db-query-footer"><span>Limited local SQL interpreter · mutations require a WHERE clause for DELETE</span><Button size="sm" variant="accent" disabled={busy} onClick={() => void execute()}><Play size={13} /> Run query</Button></div></div>
          <div className="builder-db-query-card"><div className="builder-db-query-title"><h3>Ask in plain English</h3><span>Mock query helper</span></div><div className="builder-ask-query"><Input value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void ask(); }} placeholder="How many bookings are there?" /><Button size="sm" variant="outline" disabled={busy || !question.trim()} onClick={() => void ask()}>Ask</Button></div></div>
          {error && <div className="builder-inline-error" role="alert">{error}</div>}
          {result && <div className="builder-db-result"><div className="builder-db-result-title"><strong>Query result</strong><span>{result.message}</span></div>{result.rows.length ? <div className="builder-db-grid-wrap"><table className="builder-data-table"><thead><tr>{result.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{result.rows.map((row, index) => <tr key={`${row.id}-${index}`}>{result.columns.map((column) => <td key={column}>{String(row[column] ?? "—")}</td>)}</tr>)}</tbody></table></div> : null}</div>}
        </div>
      )}

      {tab === "schema" && (
        <div className="builder-db-schema-grid">{tables.map((item) => <article key={item.name}><header><Database size={15} /><strong>{item.name}</strong><span>{item.rows.length} rows</span></header>{item.columns.map((column) => <div key={column.name}><code>{column.name}</code><span>{column.type}{column.nullable ? " · nullable" : " · required"}</span>{column.name === "id" && <small>PK</small>}</div>)}</article>)}</div>
      )}

      {tab === "migrations" && (
        <div className="builder-db-history-list"><h3>Schema migrations</h3>{project.database.migrations.filter((item) => item.environment === environment).map((migration) => <article key={migration.id}><span className="builder-history-check">✓</span><div><strong>{migration.name}</strong><small>{new Date(migration.appliedAt).toLocaleString()}</small></div><span>{migration.environment}</span></article>)}{!project.database.migrations.some((item) => item.environment === environment) && <p>No migrations have been applied to this environment.</p>}</div>
      )}

      {tab === "backups" && (
        <div className="builder-db-history-list"><div className="builder-db-backup-heading"><div><h3>Database backups</h3><p>Backups are local mock snapshots, separate for each environment.</p></div><Button size="sm" variant="accent" disabled={busy} onClick={() => void runAction(() => builderApi.createBackup(ownerId, project.id, environment), "Database backup created.")}><Download size={14} /> Create backup</Button></div>{project.database.backups.filter((backup) => backup.environment === environment).map((backup) => <article key={backup.id}><span className="builder-history-check"><Database size={14} /></span><div><strong>{backup.name}</strong><small>{new Date(backup.createdAt).toLocaleString()}</small></div><Button size="sm" variant="outline" onClick={() => { if (window.confirm(`Restore ${backup.name}? Current ${environment} data will be replaced.`)) void runAction(() => builderApi.restoreBackup(ownerId, project.id, backup.id), "Backup restored."); }}><RotateCcw size={13} /> Restore</Button></article>)}</div>
      )}

      {tab === "settings" && (
        <DatabaseSettings project={project} ownerId={ownerId} onProjectChange={onProjectChange} notify={notify} />
      )}

      {error && tab !== "sql" && <div className="builder-inline-error" role="alert">{error}</div>}

      {modal && table && (
        <div className="builder-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) setModal(null); }}>
          <section className="builder-modal-card" role="dialog" aria-modal="true" aria-labelledby="builder-row-title">
            <header><h2 id="builder-row-title">{modal === "edit" ? "Edit database row" : "Add database row"}</h2><button type="button" onClick={() => setModal(null)} aria-label="Close dialog">×</button></header>
            <div className="builder-row-form">{table.columns.filter((column) => column.name !== "id").map((column) => <label key={column.name}>{column.name}<input type={column.type === "number" ? "number" : column.type === "email" ? "email" : "text"} value={formValues[column.name] ?? ""} onChange={(event) => setFormValues((current) => ({ ...current, [column.name]: event.target.value }))} placeholder={column.type} /></label>)}</div>
            {error && <p className="builder-inline-error" role="alert">{error}</p>}
            <footer><Button size="sm" variant="outline" onClick={() => setModal(null)}>Cancel</Button><Button size="sm" variant="accent" disabled={busy} onClick={() => void saveRow()}>Save row</Button></footer>
          </section>
        </div>
      )}
    </section>
  );
}

function DatabaseSettings({
  project,
  ownerId,
  onProjectChange,
  notify,
}: {
  project: BuilderProject;
  ownerId: string;
  onProjectChange: () => Promise<void>;
  notify: (message: string, type?: "success" | "error" | "info") => void;
}) {
  const [pooling, setPooling] = useState(project.database.settings.connectionPooling);
  const [connections, setConnections] = useState(project.database.settings.maxConnections);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await builderApi.updateProject(ownerId, project.id, {
        database: {
          ...project.database,
          settings: { connectionPooling: pooling, maxConnections: connections },
        },
      });
      await onProjectChange();
      notify("Mock database settings saved.", "success");
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "Could not save database settings.", "error");
    } finally { setBusy(false); }
  };
  return <div className="builder-db-settings">
    <header><h3>Database settings</h3><p>Settings are stored locally for this project and environment view.</p></header>
    <label className="builder-db-setting-row"><span><strong>Connection pooling</strong><small>Reuse mock database connections to reduce setup overhead.</small></span><button type="button" className={`builder-toggle${pooling ? " is-on" : ""}`} onClick={() => setPooling((value) => !value)} aria-label="Toggle connection pooling"><i /></button></label>
    <label className="builder-db-setting-row"><span><strong>Maximum connections</strong><small>Mock connection limit for the project database.</small></span><input type="number" min="1" max="100" value={connections} onChange={(event) => setConnections(Math.max(1, Math.min(100, Number(event.target.value))))} /></label>
    <Button size="sm" variant="accent" disabled={busy} onClick={() => void save()}>Save database settings</Button>
  </div>;
}
