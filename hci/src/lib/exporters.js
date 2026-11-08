const COLUMNS = ['Student ID', 'Name', 'Program', 'Section', 'Time In', 'Status', 'Note'];
const toRow = (r) => [r.studentId, r.name, r.program, r.section, r.time, r.status, r.note];

export function exportCsv(records, eventName) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [COLUMNS, ...records.map(toRow)].map((row) => row.map(escape).join(','));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  download(blob, `${slug(eventName)}-attendance.csv`);
}

// The PDF library is large, so it is only downloaded when someone clicks Export PDF.
export async function exportPdf(records, event) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(16);
  doc.text('TapIn – Attendance Report', 14, 16);
  doc.setFontSize(10);
  doc.text(`${event.name} · ${event.venue} · ${event.date}`, 14, 23);
  autoTable(doc, {
    startY: 28,
    head: [COLUMNS],
    body: records.map(toRow),
    headStyles: { fillColor: [15, 30, 61] },
    styles: { fontSize: 9 },
  });
  doc.save(`${slug(event.name)}-attendance.pdf`);
}

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
