/**
 * Parser tabel angsuran leasing (format contoh: docs/contoh-table-angsuran.xlsx).
 *
 * Satu sheet boleh berisi beberapa kontrak berdampingan. Tiap blok = 5 kolom berurutan:
 *   No | Payment Amount | Interest | Principal | Principal Balance
 * Baris di atas header blok: nama pihak pembiayaan (kolom No) dan nomor kontrak (kolom Principal Balance).
 * Baris No = 0 adalah saldo awal; No 1..n adalah angsuran bulanan (tanpa tanggal — jatuh tempo dari tanggal mulai).
 *
 * Dua pola yang dikenali:
 *  - SPLIT    : bunga dirinci per baris; saldo awal = pokok; Σ pokok baris = saldo awal.
 *  - EMBEDDED : baris 0 berisi pokok (Principal) & total bunga (Interest); saldo = pokok + bunga; bunga baris = 0.
 *               Bunga dialokasikan proporsional terhadap angsuran (sisa pembulatan ke baris terakhir).
 * Semua nilai dihitung dalam sen (integer) agar total pokok persis sama dengan pokok kontrak.
 */

const norm = (value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const isHeaderStart = (row, c) => norm(row[c]) === 'no'
  && norm(row[c + 1]).startsWith('payment')
  && norm(row[c + 2]).startsWith('interest')
  && norm(row[c + 3]) === 'principal'
  && norm(row[c + 4]).startsWith('principal balance');

/** Angka dari sel: number, atau teks "Rp1,234,567.89" / "Rp-" / "(1,000)". */
export function toCents(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value * 100) : 0;
  let text = String(value).trim();
  if (!text || /^rp\s*-$/i.test(text) || text === '-') return 0;
  const negative = /^\(.*\)$/.test(text) || text.startsWith('-');
  text = text.replace(/rp/i, '').replace(/[()\s-]/g, '');
  // Format Indonesia "1.234.567,89" vs internasional "1,234,567.89".
  if (/,\d{1,2}$/.test(text) && text.includes('.')) text = text.replace(/\./g, '').replace(',', '.');
  else text = text.replace(/,/g, '');
  const n = Number(text);
  return Number.isFinite(n) ? Math.round(n * 100) * (negative ? -1 : 1) : 0;
}

export const centsToMoney = (cents) => (Math.round(cents) / 100).toFixed(2);

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function parseBlock(rows, headerIndex, c) {
  const title = rows[headerIndex - 1] || [];
  const providerName = String(title[c] ?? '').trim() || null;
  const contractNumber = String(title[c + 4] ?? '').trim() || null;
  const data = [];
  for (let r = headerIndex + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const no = row[c];
    if (no === null || no === undefined || no === '' || !Number.isFinite(Number(no))) continue;
    data.push({ no: Number(no), pay: toCents(row[c + 1]), interest: toCents(row[c + 2]), principal: toCents(row[c + 3]), balance: toCents(row[c + 4]) });
  }
  const opening = data.find((d) => d.no === 0);
  const lines = data.filter((d) => d.no > 0).sort((a, b) => a.no - b.no);
  const errors = [];
  if (!opening) errors.push('Baris No 0 (saldo awal) tidak ditemukan');
  if (!lines.length) errors.push('Tidak ada baris angsuran');
  lines.forEach((line, index) => { if (line.no !== index + 1) errors.push(`Nomor angsuran tidak berurutan di baris No ${line.no}`); });
  if (errors.length) return { provider_name: providerName, contract_number: contractNumber, errors };

  const sumPrincipalRows = lines.reduce((s, l) => s + l.principal, 0);
  const sumPay = lines.reduce((s, l) => s + l.pay, 0);
  const tolerance = Math.max(2, lines.length); // pembulatan sen per baris di sumber
  let pattern;
  let principal;
  let installments;

  const embedded = opening.principal > 0 && opening.interest > 0 && lines.every((l) => l.interest === 0)
    && Math.abs(sumPrincipalRows - opening.balance) <= tolerance && Math.abs(opening.principal + opening.interest - opening.balance) <= tolerance;

  if (embedded) {
    pattern = 'EMBEDDED';
    principal = opening.principal;
    const totalInterest = opening.balance - opening.principal;
    let allocated = 0;
    installments = lines.map((l, index) => {
      const last = index === lines.length - 1;
      const interest = last ? totalInterest - allocated : Math.round(l.pay * totalInterest / sumPay);
      allocated += interest;
      return { no: l.no, pay: l.pay, interest, principal: l.pay - interest };
    });
  } else {
    pattern = 'SPLIT';
    principal = opening.balance;
    if (Math.abs(sumPrincipalRows - principal) > tolerance) {
      return { provider_name: providerName, contract_number: contractNumber, errors: [`Total pokok baris (${centsToMoney(sumPrincipalRows)}) tidak sama dengan saldo awal (${centsToMoney(principal)})`] };
    }
    installments = lines.map((l) => ({ no: l.no, pay: l.pay || l.principal + l.interest, interest: l.interest, principal: l.principal }));
  }

  // Selisih pembulatan pokok ditaruh di baris terakhir agar Σ pokok = pokok kontrak persis.
  const diff = principal - installments.reduce((s, l) => s + l.principal, 0);
  if (diff) installments[installments.length - 1].principal += diff;
  if (installments.some((l) => l.principal < 0 || l.interest < 0)) {
    return { provider_name: providerName, contract_number: contractNumber, errors: ['Ada pokok/bunga negatif setelah penyesuaian'] };
  }

  // Rupiah penuh (sama dengan AssetPurchasePolicy.roundScheduleRow di server): total baris = ⌈pokok + bunga⌉,
  // pokok = ⌈pokok⌉, bunga = total − pokok → tagihan per baris tetap; pokok kontrak = Σ pokok bulat.
  const up = (cents) => Math.ceil(Math.round(cents) / 100) * 100;
  for (const l of installments) {
    const total = up(l.principal + l.interest);
    const roundedPrincipal = Math.min(up(l.principal), total);
    l.interest = total - roundedPrincipal;
    l.principal = roundedPrincipal;
  }
  principal = installments.reduce((s, l) => s + l.principal, 0);

  const totalInterest = installments.reduce((s, l) => s + l.interest, 0);
  let rate;
  if (pattern === 'SPLIT') {
    let balance = principal;
    const monthly = [];
    for (const l of installments) {
      if (l.interest > 0 && balance > 0) monthly.push(l.interest / balance);
      balance -= l.principal;
    }
    const m = median(monthly);
    rate = m == null ? 0 : Math.round(m * 12 * 10000) / 100;
  } else {
    rate = principal > 0 ? Math.round((totalInterest / principal / (installments.length / 12)) * 10000) / 100 : 0;
  }

  let running = principal;
  return {
    provider_name: providerName,
    contract_number: contractNumber,
    pattern,
    tenor_months: installments.length,
    principal_amount: centsToMoney(principal),
    total_interest: centsToMoney(totalInterest),
    total_payment: centsToMoney(principal + totalInterest),
    first_payment: centsToMoney(installments[0].principal + installments[0].interest),
    estimated_rate: rate,
    installments: installments.map((l) => {
      running -= l.principal;
      return {
        installment_number: l.no,
        principal_amount: centsToMoney(l.principal),
        interest_amount: centsToMoney(l.interest),
        total_due: centsToMoney(l.principal + l.interest),
        balance_after: centsToMoney(Math.max(0, running))
      };
    }),
    errors: []
  };
}

/** rows = array 2D (XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null })). */
export function parseInstallmentRows(rows) {
  const blocks = [];
  (rows || []).forEach((row, r) => {
    if (!Array.isArray(row)) return;
    for (let c = 0; c < row.length; c++) {
      if (isHeaderStart(row, c)) blocks.push(parseBlock(rows, r, c));
    }
  });
  return blocks;
}

/** Baca semua sheet workbook (XLSX module & ArrayBuffer diberikan pemanggil). */
export function parseInstallmentWorkbook(XLSX, buffer) {
  const workbook = XLSX.read(buffer, { type: 'array' });
  return workbook.SheetNames.flatMap((name) => parseInstallmentRows(XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, raw: true, defval: null, blankrows: true }))
    .map((block) => ({ ...block, sheet: name })));
}
