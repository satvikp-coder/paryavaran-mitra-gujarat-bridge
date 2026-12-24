import type { StaleContactReport, StaleReportIssueType } from '../types/app';

export const STALE_REPORTS_STORAGE_KEY = 'pm_stale_reports_v1';

function persistStaleReports(reports: StaleContactReport[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STALE_REPORTS_STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

export function readStaleReports(): StaleContactReport[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STALE_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStaleReport(input: {
  authorityId: string;
  authorityName: string;
  issueType: StaleReportIssueType;
  note: string;
}): StaleContactReport {
  const report: StaleContactReport = {
    id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    authorityId: input.authorityId,
    authorityName: input.authorityName,
    issueType: input.issueType,
    note: input.note.trim(),
    createdAt: new Date().toISOString(),
  };

  const existing = readStaleReports();
  persistStaleReports([report, ...existing]);

  return report;
}

export function deleteStaleReport(id: string): StaleContactReport[] {
  const existing = readStaleReports();
  const next = existing.filter((report) => report.id !== id);
  persistStaleReports(next);
  return next;
}

export function escapeCsvCell(value: string): string {
  // A leading = + - @ makes spreadsheets run the cell as a formula; an apostrophe keeps it text.
  const text = /^\s*[=+\-@]|^[\t\r]/.test(value) ? `'${value}` : value;
  const needsQuotes = /[",\r\n]/.test(text);
  const escaped = text.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export function formatStaleReportsForSheetsCsv(reports: StaleContactReport[]): string {
  const header = ['Report ID', 'Authority ID', 'Authority Name', 'Issue Type', 'Note', 'Reported At'];
  const rows = reports.map((r) => [
    escapeCsvCell(r.id),
    escapeCsvCell(r.authorityId),
    escapeCsvCell(r.authorityName),
    escapeCsvCell(r.issueType),
    escapeCsvCell(r.note),
    escapeCsvCell(r.createdAt),
  ]);
  return [header.join(','), ...rows.map((cols) => cols.join(','))].join('\n');
}
