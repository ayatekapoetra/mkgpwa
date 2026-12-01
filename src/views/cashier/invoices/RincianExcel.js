import * as XLSX from "xlsx";

/**
 * Format Excel rincian item invoice: unduh template sesuai kolom jenis jasa, lalu baca kembali file yang diisi.
 * Sheet "Rincian": baris 1 = judul kolom (label template + "Nilai (Rp)"), data mulai baris 2.
 * Pembacaan memakai nilai sel mentah (bukan teks tampilan), jadi desimal yang disembunyikan format sel tetap terbaca.
 */

export const AMOUNT_HEADER = "Nilai (Rp)";
export const MAX_IMPORT_ROWS = 500;
const SHEET = "Rincian";
const TOTAL_ROW = /^(sub\s*)?total|^jumlah|^grand/i;

const norm = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9%≥<]+/g, " ")
    .trim();

const fileSafe = (text) =>
  String(text || "rincian")
    .replace(/[^A-Za-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "rincian";

/** Workbook template (tanpa menulis file) — dipisah agar bisa diuji. */
export function buildTemplateWorkbook(columns, { itemName = "", itemCode = "" } = {}) {
  const header = [...columns.map((c) => c.label), AMOUNT_HEADER];
  const sheet = XLSX.utils.aoa_to_sheet([header]);
  sheet["!cols"] = header.map((label, i) => ({ wch: Math.max(12, Math.min(28, String(label).length + 4 + (i === header.length - 1 ? 6 : 0))) }));
  sheet["!freeze"] = { xSplit: 0, ySplit: 1 };

  const numberCols = columns.filter((c) => c.type === "number").map((c) => c.label);
  const guide = XLSX.utils.aoa_to_sheet([
    ["Petunjuk pengisian rincian invoice"],
    [],
    ["Jenis jasa", itemName ? `${itemName}${itemCode ? ` (${itemCode})` : ""}` : "-"],
    [],
    ["1.", `Isi data mulai baris 2 pada sheet "${SHEET}". Jangan mengubah judul kolom di baris 1.`],
    ["2.", `Kolom "${AMOUNT_HEADER}" wajib diisi angka untuk setiap baris; boleh negatif (mis. selisih tonase). Tot. Harga item = jumlah kolom ini.`],
    ["3.", numberCols.length ? `Kolom angka: ${numberCols.join(", ")}. Isi sebagai angka (bukan teks).` : "Kolom selain Nilai bersifat keterangan (teks bebas)."],
    ["4.", "Baris kosong dan baris TOTAL/JUMLAH diabaikan. Maksimal 500 baris."],
    ["5.", "Simpan file lalu unggah lewat dialog Upload Excel pada item invoice."],
  ]);
  guide["!cols"] = [{ wch: 14 }, { wch: 110 }];

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, SHEET);
  XLSX.utils.book_append_sheet(book, guide, "Petunjuk");
  return book;
}

export function templateFileName({ itemCode = "", itemName = "" } = {}) {
  return `format-rincian-${fileSafe(itemCode || itemName)}.xlsx`;
}

/** Unduh template ke perangkat pengguna. */
export function downloadTemplate(columns, meta = {}) {
  XLSX.writeFile(buildTemplateWorkbook(columns, meta), templateFileName(meta));
}

const pad = (n) => String(n).padStart(2, "0");
const dateText = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

const ID_NUMBER = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 });

/**
 * Angka → teks gaya Indonesia (7432.125 → "7.432,125"). Bila tanpa ribuan dan tepat 3 desimal (1,234) ditambah
 * satu nol ("1,2340") agar tidak terbaca sebagai ribuan oleh parser angka.
 */
export const numberText = (value) => {
  const text = ID_NUMBER.format(value);
  return /^-?\d{1,3},\d{3}$/.test(text) ? `${text}0` : text;
};

/** Nilai sel → teks rincian. Kolom angka diformat Indonesia; kolom teks berisi angka bulat apa adanya (mis. Hole ID). */
const cellText = (value, type = "text") => {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : dateText(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "";
    return type === "number" || !Number.isInteger(value) ? numberText(value) : String(value);
  }
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  return String(value).trim();
};

/**
 * Nilai sel kolom Nilai → angka mentah 2 desimal ("1234.50"), atau null bila bukan angka.
 * @param {(text: string) => string|null} parseText parser teks angka (format Indonesia/Inggris, "Rp", negatif)
 */
const amountOf = (value, parseText) => {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    const cents = Math.round(value * 100);
    const abs = Math.abs(cents);
    return `${cents < 0 ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
  }
  const text = cellText(value);
  return text ? parseText(text) : null;
};

/** Cari baris judul: baris (dari 10 teratas) yang paling banyak cocok dengan label kolom template. */
function findHeader(rows, columns) {
  const labels = new Map(columns.map((c) => [norm(c.label), c.key]));
  labels.set(norm(AMOUNT_HEADER), "__amount");
  labels.set("nilai", "__amount");
  labels.set("total", "__amount");
  let best = null;
  rows.slice(0, 10).forEach((row, index) => {
    const map = {};
    let hits = 0;
    (row || []).forEach((cell, ci) => {
      const key = labels.get(norm(cell));
      if (key && !Object.values(map).includes(key)) {
        map[ci] = key;
        hits += 1;
      }
    });
    if (hits && Object.values(map).includes("__amount") && (!best || hits > best.hits)) best = { index, map, hits };
  });
  return best;
}

/**
 * Baca rincian dari baris-baris sheet (array of arrays, nilai mentah).
 * Judul kolom dicocokkan dengan label template; bila tidak ada judul yang cocok, kolom dibaca berurutan
 * dan sel terakhir yang terisi dianggap Nilai.
 * @returns {{ rows: Array<{ cells: object, amount: string|null, line: number }>, invalid: number[], skipped: number, headerFound: boolean }}
 */
export function parseRincianRows(rawRows, columns, { parseText, complete } = {}) {
  const rows = (rawRows || []).map((r) => (Array.isArray(r) ? r : []));
  const typeOf = Object.fromEntries(columns.map((c) => [c.key, c.type]));
  const header = findHeader(rows, columns);
  const start = header ? header.index + 1 : 0;
  const result = { rows: [], invalid: [], skipped: 0, truncated: false, headerFound: Boolean(header) };

  for (let i = start; i < rows.length; i += 1) {
    const row = rows[i];
    const line = i + 1; // nomor baris Excel
    if (row.every((v) => cellText(v) === "")) continue;
    if (result.rows.length >= MAX_IMPORT_ROWS) {
      result.truncated = true;
      break;
    }

    const cells = {};
    let rawAmount;
    if (header) {
      Object.entries(header.map).forEach(([ci, key]) => {
        if (key === "__amount") rawAmount = row[ci];
        else {
          const text = cellText(row[ci], typeOf[key]).slice(0, 120);
          if (text) cells[key] = text;
        }
      });
    } else {
      const filled = row.map((v) => cellText(v));
      let last = filled.length - 1;
      while (last >= 0 && filled[last] === "") last -= 1;
      rawAmount = row[last];
      columns.forEach((c, ci) => {
        const text = ci < last ? cellText(row[ci], c.type) : "";
        if (text) cells[c.key] = text.slice(0, 120);
      });
    }

    const firstText = Object.values(cells)[0] || "";
    if (TOTAL_ROW.test(firstText) && Object.keys(cells).length <= 1) {
      result.skipped += 1;
      continue;
    }

    let amount = amountOf(rawAmount, parseText || (() => null));
    let rowCells = cells;
    if (amount === null && complete) {
      const patch = complete(cells);
      if (patch && patch.amount != null) {
        amount = patch.amount;
        rowCells = patch.cells || cells;
      }
    }
    if (amount === null) {
      result.invalid.push(line);
      continue;
    }
    result.rows.push({ cells: rowCells, amount, line });
  }
  return result;
}

/** Baca file Excel/CSV (ArrayBuffer) → baris mentah sheet "Rincian" (atau sheet pertama). */
export function readWorkbookRows(arrayBuffer) {
  const book = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
  const name = book.SheetNames.find((n) => n.trim().toLowerCase() === SHEET.toLowerCase()) || book.SheetNames[0];
  if (!name) return [];
  return XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, raw: true, defval: null, blankrows: true });
}
