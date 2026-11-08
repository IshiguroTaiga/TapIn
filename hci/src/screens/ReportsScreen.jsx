import { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, Search } from 'lucide-react';
import { AdminShell } from '../components/Shells';
import { StatusChip } from '../components/ui';
import { EVENT } from '../data/mock';
import { exportCsv, exportPdf } from '../lib/exporters';
import { useStore } from '../store';

const FILTERS = ['All', 'Present', 'Needs review', 'Blocked'];

/** Screen 6 – Attendance Reports (PDF / CSV export) */
export default function ReportsScreen({ route }) {
  const { records, notify } = useStore();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const c = { All: records.length, Present: 0, 'Needs review': 0, Blocked: 0 };
    records.forEach((r) => { c[r.status] += 1; });
    return c;
  }, [records]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter(
      (r) => (filter === 'All' || r.status === filter) &&
        (!q || r.name.toLowerCase().includes(q) || r.studentId.includes(q)),
    );
  }, [records, filter, query]);

  const doExport = async (kind) => {
    if (!rows.length) return notify('Nothing to export with the current filter', 'error');
    try {
      if (kind === 'pdf') await exportPdf(rows, EVENT);
      else exportCsv(rows, EVENT.name);
    } catch {
      return notify('Export failed – please try again', 'error');
    }
    notify(`Exported ${rows.length} record${rows.length === 1 ? '' : 's'} as ${kind.toUpperCase()}`, 'success');
  };

  return (
    <AdminShell
      route={route}
      title="Attendance Reports"
      subtitle={`${EVENT.name} · ${EVENT.date}`}
      actions={
        <>
          <button className="btn btn-outline" onClick={() => doExport('csv')}>
            <FileSpreadsheet size={16} /> Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => doExport('pdf')}>
            <FileDown size={16} /> Export PDF
          </button>
        </>
      }
    >
      <div className="stats">
        <div className="stat"><span>Total check-ins</span><strong>{counts.All}</strong></div>
        <div className="stat tone-green"><span>Present</span><strong>{counts.Present}</strong></div>
        <div className="stat tone-amber"><span>Needs review</span><strong>{counts['Needs review']}</strong></div>
        <div className="stat tone-red"><span>Blocked</span><strong>{counts.Blocked}</strong></div>
      </div>

      <section className="card">
        <div className="toolbar">
          <div className="tabs" role="tablist">
            {FILTERS.map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
                {f} <span className="count">{counts[f]}</span>
              </button>
            ))}
          </div>
          <label className="search">
            <Search size={16} aria-hidden />
            <input placeholder="Search name or ID" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search name or Student ID" />
          </label>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student ID</th><th>Name</th><th>Program</th><th>Time in</th><th>Status</th><th>Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="mono">{r.studentId}</td>
                  <td>{r.name}</td>
                  <td>{r.program} {r.section}</td>
                  <td>{r.time}</td>
                  <td><StatusChip status={r.status} /></td>
                  <td className="muted">{r.note || '—'}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={6} className="empty">No records match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
