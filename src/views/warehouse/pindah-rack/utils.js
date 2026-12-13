// Helper murni form Barang Pindah Rack (diuji di test/rack-move-utils.test.cjs).

const round = (value, digits = 8) => {
  const n = Number(value);
  return Number.isFinite(n) ? Number(n.toFixed(digits)) : 0;
};

const sameUom = (a, b) => String(a || '').trim().toUpperCase() !== '' && String(a || '').trim().toUpperCase() === String(b || '').trim().toUpperCase();

let seq = 0;
export const createEmptyLine = (overrides = {}) => ({
  key: `line-${Date.now()}-${(seq += 1)}`,
  barang: null,
  rack_from: '',
  rack_to: '',
  uom: '',
  qty: '',
  narasi: '',
  sourceRacks: [],
  ...overrides
});

/** Pilihan satuan: satuan order, dan satuan pakai bila berbeda (dengan faktor konversi). */
export const uomOptions = (barang) => {
  if (!barang) return [];
  const options = [{ value: barang.satuan, label: `${barang.satuan} (satuan order)` }];
  const factor = Number(barang.pembagi_pakai) || 1;
  if (barang.stn_pakai && !sameUom(barang.stn_pakai, barang.satuan) && factor > 0 && factor !== 1) {
    options.push({ value: barang.stn_pakai, label: `${barang.stn_pakai} (satuan pakai, 1 ${barang.satuan} = ${factor} ${barang.stn_pakai})` });
  }
  return options;
};

/** Qty dalam satuan order — sama dengan konversi di server (RackStockLedger). */
export const toOrderQty = (barang, qty, uom) => {
  const value = round(qty);
  if (!barang) return value;
  const factor = Number(barang.pembagi_pakai) || 1;
  if (uom && sameUom(uom, barang.stn_pakai) && !sameUom(uom, barang.satuan) && factor > 0 && factor !== 1) return round(value / factor);
  return value;
};

/**
 * Validasi sisi klien sebelum kirim (server tetap memvalidasi ulang).
 * Qty dijumlahkan per (barang, rack asal) agar beberapa baris dari rack yang sama tidak melebihi stok.
 */
export const validateLines = (lines = []) => {
  const errors = [];
  if (!lines.length) errors.push('Minimal satu barang yang dipindahkan');
  const demand = new Map();
  lines.forEach((line, index) => {
    const no = index + 1;
    if (!line.barang) return errors.push(`Baris ${no}: barang belum dipilih`);
    if (!line.rack_from) return errors.push(`Baris ${no}: rack asal belum dipilih`);
    if (!line.rack_to) return errors.push(`Baris ${no}: rack tujuan belum dipilih`);
    if (String(line.rack_from) === String(line.rack_to)) return errors.push(`Baris ${no}: rack asal dan tujuan tidak boleh sama`);
    const qty = toOrderQty(line.barang, line.qty, line.uom || line.barang.satuan);
    if (!(qty > 0)) return errors.push(`Baris ${no}: qty harus lebih dari 0`);
    const key = `${line.barang.id}|${line.rack_from}`;
    const source = (line.sourceRacks || []).find((rack) => String(rack.id) === String(line.rack_from));
    const current = demand.get(key) || { qty: 0, stok: source ? Number(source.stok) : null, kode: line.barang.kode, rack: source?.kode, rows: [] };
    current.qty = round(current.qty + qty);
    current.rows.push(no);
    demand.set(key, current);
    return null;
  });
  for (const entry of demand.values()) {
    if (entry.stok !== null && entry.qty > entry.stok) {
      errors.push(`${entry.kode} di rack ${entry.rack}: total dipindah ${entry.qty} melebihi stok ${entry.stok} (baris ${entry.rows.join(', ')})`);
    }
  }
  return errors;
};

export const buildPayload = (values) => ({
  trx_date: values.trx_date,
  gudang_id: Number(values.gudang_id),
  mode: values.mode === 'RACK' ? 'RACK' : 'ITEM',
  alasan: String(values.alasan || '').trim(),
  items: values.lines.map((line) => ({
    barang_id: Number(line.barang.id),
    rack_from: Number(line.rack_from),
    rack_to: Number(line.rack_to),
    qty: Number(line.qty),
    uom: line.uom || line.barang.satuan,
    narasi: String(line.narasi || '').trim()
  }))
});

/** Mode "pindah seluruh isi rack": satu baris per barang dengan qty = seluruh stok (satuan order). */
export const linesFromRackContents = (contents = [], rackFrom, rackTo, sourceRack = null) =>
  contents
    .filter((row) => Number(row.stok) > 0)
    .map((row) =>
      createEmptyLine({
        barang: row,
        rack_from: rackFrom,
        rack_to: rackTo,
        uom: row.satuan,
        qty: String(round(row.stok)),
        sourceRacks: sourceRack ? [{ ...sourceRack, stok: Number(row.stok) }] : []
      })
    );

export const movementLabel = (sourceType, direction) => {
  if (sourceType === 'RACK_MOVE_VOID') return direction === 'REVERSAL_IN' ? 'Void · kembali ke rack asal' : 'Void · keluar dari rack tujuan';
  return direction === 'IN' ? 'Masuk rack tujuan' : 'Keluar rack asal';
};

export const formatQty = (value) =>
  Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 4 });
