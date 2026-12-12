/**
 * Unified Export Engine for HYBRID ERP
 * Supports: Excel (.xls), CSV (.csv), JSON data (.json), and Print/PDF
 */

export interface ExportColumn<T> {
  header: string;
  key: keyof T | string;
  format?: (value: any, item: T) => string | number;
}

export function exportToCsv<T>(
  filename: string,
  columns: ExportColumn<T>[],
  data: T[]
): void {
  const headers = columns.map((col) => `"${col.header.replace(/"/g, '""')}"`).join(',');
  const rows = data.map((item) =>
    columns
      .map((col) => {
        let val: any;
        if (typeof col.format === 'function') {
          val = col.format((item as any)[col.key], item);
        } else {
          val = (item as any)[col.key];
        }
        if (val === undefined || val === null) val = '';
        if (typeof val === 'number') return String(val);
        const str = String(val).replace(/"/g, '""').replace(/\r?\n/g, ' ');
        return `"${str}"`;
      })
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

function cellValue<T>(col: ExportColumn<T>, item: T) {
  const raw = typeof col.format === 'function' ? col.format((item as any)[col.key], item) : (item as any)[col.key];
  if (raw === undefined || raw === null) return '';
  return raw;
}

function isNumeric(value: unknown) {
  return typeof value === 'number' || (value !== '' && value !== null && value !== undefined && !Number.isNaN(Number(value)) && !String(value).startsWith('0'));
}

export function exportToExcel<T>(
  filename: string,
  sheetName: string,
  columns: ExportColumn<T>[],
  data: T[]
): void {
  const headerXml = columns
    .map((column) => `<Cell ss:StyleID="header"><Data ss:Type="String">${escapeXml(column.header)}</Data></Cell>`)
    .join('');
  const rowsXml = data.map((item, index) => {
    const style = index % 2 === 0 ? 'odd' : 'even';
    const cells = columns.map((column) => {
      const value = cellValue(column, item);
      const numeric = isNumeric(value);
      return `<Cell ss:StyleID="${numeric ? `${style}Num` : style}"><Data ss:Type="${numeric ? 'Number' : 'String'}">${escapeXml(String(value))}</Data></Cell>`;
    }).join('');
    return `<Row>${cells}</Row>`;
  }).join('');

  const numericIndex = columns.findIndex((column) => data.some((item) => isNumeric(cellValue(column, item))));
  const labelIndex = Math.max(0, columns.findIndex((_, index) => index !== numericIndex));
  const max = numericIndex >= 0 ? Math.max(1, ...data.map((item) => Number(cellValue(columns[numericIndex], item)) || 0)) : 1;
  const chartRows = numericIndex < 0 ? '' : data.map((item) => {
    const label = String(cellValue(columns[labelIndex], item) ?? '');
    const amount = Number(cellValue(columns[numericIndex], item)) || 0;
    const bar = '#'.repeat(Math.max(1, Math.round((amount / max) * 24)));
    return `<Row><Cell ss:StyleID="odd"><Data ss:Type="String">${escapeXml(label)}</Data></Cell><Cell ss:StyleID="oddNum"><Data ss:Type="Number">${amount}</Data></Cell><Cell ss:StyleID="bar"><Data ss:Type="String">${bar}</Data></Cell></Row>`;
  }).join('');

  const excelTemplate = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#047857" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#064E3B"/></Borders></Style>
  <Style ss:ID="odd"><Alignment ss:Horizontal="Left"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
  <Style ss:ID="even"><Interior ss:Color="#F0FDFA" ss:Pattern="Solid"/><Alignment ss:Horizontal="Left"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
  <Style ss:ID="oddNum"><Alignment ss:Horizontal="Right"/><NumberFormat ss:Format="#,##0"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
  <Style ss:ID="evenNum"><Interior ss:Color="#F0FDFA" ss:Pattern="Solid"/><Alignment ss:Horizontal="Right"/><NumberFormat ss:Format="#,##0"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
  <Style ss:ID="bar"><Font ss:Color="#047857" ss:FontName="Consolas"/><Alignment ss:Horizontal="Left"/></Style>
 </Styles>
 <Worksheet ss:Name="${escapeXml((sheetName || 'Data').slice(0, 28))}">
  <Table>${columns.map(() => '<Column ss:AutoFitWidth="1" ss:Width="140"/>').join('')}
   <Row ss:Height="22">${headerXml}</Row>
   ${rowsXml}
  </Table>
 </Worksheet>
 ${chartRows ? `<Worksheet ss:Name="Grafik"><Table><Column ss:Width="180"/><Column ss:Width="120"/><Column ss:Width="220"/><Row ss:Height="22"><Cell ss:StyleID="header"><Data ss:Type="String">Label</Data></Cell><Cell ss:StyleID="header"><Data ss:Type="String">${escapeXml(columns[numericIndex].header)}</Data></Cell><Cell ss:StyleID="header"><Data ss:Type="String">Batang</Data></Cell></Row>${chartRows}</Table></Worksheet>` : ''}
</Workbook>`;

  const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel;charset=utf-8' });
  downloadBlob(blob, filename.endsWith('.xls') ? filename : `${filename}.xls`);
}

export function exportToJson<T>(filename: string, data: T[] | Record<string, any>): void {
  const jsonContent = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

export function printTableReport<T>(
  title: string,
  subtitle: string,
  columns: ExportColumn<T>[],
  data: T[],
  companyName = 'PT HYBRID ENTERPRISE NUSANTARA'
): void {
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) {
    return;
  }

  const cellText = (value: unknown) => value === undefined || value === null || value === '' ? '-' : String(value);
  const thHtml = columns.map((column) => `<th>${escapeXml(column.header)}</th>`).join('');
  const trHtml = data.map((item) => {
    const tds = columns.map((column) => {
      const value = typeof column.format === 'function' ? column.format((item as any)[column.key], item) : (item as any)[column.key];
      const numeric = typeof value === 'number';
      return `<td class="${numeric ? 'num' : ''}">${escapeXml(cellText(value))}</td>`;
    }).join('');
    return `<tr>${tds}</tr>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeXml(title)} — HYBRID ERP</title>
  <style>
    @page { size: A4; margin: 14mm; }
    html, body { margin: 0; background: #fff; }
    body { font-family: "Segoe UI", sans-serif; color: #0f172a; }
    .sheet { max-width: 180mm; margin: 0 auto; }
    .band { background: #047857; color: #fff; padding: 16px 18px; border-radius: 12px; }
    .company { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.85; }
    .title { font-size: 20px; font-weight: 800; margin-top: 4px; }
    .subtitle { font-size: 11px; margin-top: 4px; opacity: 0.9; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th { background: #ecfdf5; color: #065f46; text-align: left; font-size: 10px; letter-spacing: 0.04em; text-transform: uppercase; padding: 8px; border-bottom: 2px solid #047857; }
    td { padding: 7px 8px; font-size: 11px; border-bottom: 1px solid #e2e8f0; }
    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
    tr:nth-child(even) td { background: #f8fafc; }
    .footer { margin-top: 18px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { .noprint { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="band">
      <div class="company">${escapeXml(companyName)}</div>
      <div class="title">${escapeXml(title)}</div>
      <div class="subtitle">${escapeXml(subtitle)} · ${data.length} baris · ${new Date().toLocaleString('id-ID')}</div>
    </div>
    <table>
      <thead><tr>${thHtml}</tr></thead>
      <tbody>${trHtml || '<tr><td>Tidak ada baris pada tampilan ini.</td></tr>'}</tbody>
    </table>
    <div class="footer"><span>HYBRID</span><span>Hanya data yang sedang ditampilkan</span></div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 300);
    };
  </script>
</body>
</html>`;

  printWindow.document.write(html);
  printWindow.document.close();
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
