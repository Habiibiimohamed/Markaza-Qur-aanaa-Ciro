import { AdmissionApplication } from '../types';
import { deriveStudentCode } from './studentIdPdf';

export interface ExportSheetResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  rowCount: number;
}

/**
 * Prevents spreadsheet formula injection (CSV/Sheets injection)
 * by prefixing untrusted values starting with =, +, -, @, tab, or CR.
 */
function safeCell(value: string | undefined | null): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  if (!str) return '';
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Creates a formatted Google Sheet containing full student admission data
 * ready for offline review and printing (Deep Blue header, frozen top row,
 * auto-sized columns, filter enabled).
 */
export async function exportAdmissionsToGoogleSheet(
  accessToken: string,
  records: AdmissionApplication[],
  sheetTitle: string
): Promise<ExportSheetResult> {
  const safeTitle = sheetTitle.trim().slice(0, 120) || 'Markaza Admissions Export';

  // 1. Create spreadsheet with a named sheet tab
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title: safeTitle },
      sheets: [
        {
          properties: {
            title: 'Admissions',
            gridProperties: {
              rowCount: Math.max(20, records.length + 10),
              columnCount: 18,
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  if (createRes.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  if (!createRes.ok) {
    const text = await createRes.text().catch(() => '');
    throw new Error(`CREATE_FAILED_${createRes.status}: ${text.slice(0, 160)}`);
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    sheets?: { properties?: { sheetId?: number } }[];
  };
  const spreadsheetId = created.spreadsheetId;
  const sheetId = created.sheets?.[0]?.properties?.sheetId ?? 0;

  // 2. Write header + all sanitized student admission records
  const headers = [
    'Student ID',
    'Application No.',
    'Full Name',
    'Gender',
    'Date of Birth',
    'Student Phone',
    'Address',
    'Guardian Name',
    'Guardian Phone',
    'Program',
    'Education Level',
    'Quran Level',
    'Photo File',
    'Document File',
    'Additional Notes',
    'Status',
    'Public Note',
    'Submitted Date',
  ];

  const rows = [
    headers,
    ...records.map((a) => [
      a.status === 'approved' ? deriveStudentCode(a.applicationNumber) : 'PENDING',
      safeCell(a.applicationNumber),
      safeCell(a.fullName),
      safeCell(a.gender),
      safeCell(a.dateOfBirth),
      safeCell(a.phone),
      safeCell(a.address),
      safeCell(a.parentName),
      safeCell(a.parentPhone),
      safeCell(a.programTitle),
      safeCell(a.educationLevel),
      safeCell(a.quranLevel),
      safeCell(a.photoFileName),
      safeCell(a.documentFileName),
      safeCell(a.additionalNotes),
      safeCell(a.status.toUpperCase()),
      safeCell(a.publicNote),
      safeCell(a.submittedDateLabel),
    ]),
  ];

  const writeRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Admissions!A1:R${rows.length}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    }
  );

  if (writeRes.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  if (!writeRes.ok) {
    const text = await writeRes.text().catch(() => '');
    throw new Error(`WRITE_FAILED_${writeRes.status}: ${text.slice(0, 160)}`);
  }

  // 3. Apply clean Deep Blue + White + Gold header formatting, basic filter, and auto-resize
  const formatRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: headers.length,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.043, green: 0.145, blue: 0.271 }, // #0B2545
                  textFormat: {
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                    bold: true,
                    fontSize: 10,
                  },
                  horizontalAlignment: 'LEFT',
                  verticalAlignment: 'MIDDLE',
                  borders: {
                    bottom: {
                      style: 'SOLID_MEDIUM',
                      color: { red: 0.784, green: 0.643, blue: 0.302 }, // #C8A44D gold
                    },
                  },
                },
              },
              fields:
                'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,borders)',
            },
          },
          {
            setBasicFilter: {
              filter: {
                range: {
                  sheetId,
                  startRowIndex: 0,
                  endRowIndex: Math.max(1, rows.length),
                  startColumnIndex: 0,
                  endColumnIndex: headers.length,
                },
              },
            },
          },
          {
            autoResizeDimensions: {
              dimensions: {
                sheetId,
                dimension: 'COLUMNS',
                startIndex: 0,
                endIndex: headers.length,
              },
            },
          },
        ],
      }),
    }
  );

  // Formatting is a nice-to-have; ignore non-fatal errors so export still succeeds
  if (!formatRes.ok && formatRes.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  return {
    spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    title: safeTitle,
    rowCount: records.length,
  };
}
