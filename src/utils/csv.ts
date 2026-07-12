/**
 * Formats a generic array of objects into a standard CSV string and prompts a file download.
 * @param data Array of objects to export
 * @param headers Map of object key to CSV column header label (e.g. { name: 'Student Name', class: 'Grade' })
 * @param filename Default filename for the downloaded CSV file
 */
export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  headers: Record<keyof T, string>,
  filename: string
) {
  if (!data || data.length === 0) {
    alert("No records available to export.");
    return;
  }

  const columns = Object.keys(headers) as Array<keyof T>;
  const csvRows: string[] = [];

  // 1. Add headers
  csvRows.push(columns.map(col => `"${String(headers[col]).replace(/"/g, '""')}"`).join(','));

  // 2. Add rows
  for (const row of data) {
    const values = columns.map(col => {
      const val = row[col];
      const cellValue = val === undefined || val === null ? '' : String(val);
      // Escape double quotes and wrap in quotes to prevent breaking commas
      return `"${cellValue.replace(/"/g, '""')}"`;
    });
    csvRows.push(values.join(','));
  }

  // 3. Create blob and download
  const csvContent = "\uFEFF" + csvRows.join("\n"); // Prepend UTF-8 BOM for proper Excel formatting
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith('.csv') ? filename : `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
