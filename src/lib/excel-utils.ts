import * as XLSX from "xlsx";

function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/\s+/g, "");
}

function normalizeRowKeys(row: Record<string, unknown>): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(row)) {
    normalized[normalizeKey(key)] = value;
  }

  return normalized;
}

export function parseExcel(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const result = event.target?.result;
        if (!result || !(result instanceof ArrayBuffer)) {
          reject(new Error("Failed to read file"));
          return;
        }

        const workbook = XLSX.read(new Uint8Array(result), { type: "array" });
        const sheetName = workbook.SheetNames[0];

        if (!sheetName) {
          resolve([]);
          return;
        }

        const worksheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet) as Record<
          string,
          unknown
        >[];

        resolve(rows.map(normalizeRowKeys));
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(reader.error ?? new Error("Failed to read file"));
    };

    reader.readAsArrayBuffer(file);
  });
}

export function generateExcel(data: any[], filename: string): void {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

  const outputName = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, outputName);
}
