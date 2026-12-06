// Util murni Fuel Management › Master (PRD-FUEL-001). Tanpa dependensi supaya bisa dites dengan node --test.

export const TABS = [
  { key: 'supplier', label: 'Supplier', addLabel: '+ Tambah Supplier' },
  { key: 'transportir', label: 'Transportir', addLabel: '+ Tambah Transportir' },
  { key: 'tangki', label: 'Tangki', addLabel: '+ Tambah Tangki' },
  { key: 'fuel-rate', label: 'Fuel Rate', addLabel: '+ Tambah Fuel Rate' },
  // FUEL-002: tab untuk Purchase Order Solar
  { key: 'harga-periode', label: 'Harga Periode', addLabel: '+ Tambah Harga Periode' },
  { key: 'alamat-kirim', label: 'Alamat Kirim', addLabel: '+ Tambah Alamat Kirim' },
  // FUEL-005: mitra transfer solar (utang/piutang antar perusahaan)
  { key: 'mitra-transfer', label: 'Mitra Transfer', addLabel: '+ Tambah Mitra' },
  // FUEL-008: daftar cabang khusus Fuel (tab ini memakai BranchTab sendiri, bukan MasterTab)
  { key: 'cabang', label: 'Cabang', addLabel: '+ Cabang' }
];

// Id baris per tab: kontrak BE supplier memakai pemasok_id, tab lain memakai id.
export const getRowId = (tab, row) => (tab === 'supplier' ? row?.pemasok_id : row?.id);

export const resolveTab = (value) => (TABS.some((t) => t.key === value) ? value : TABS[0].key);

// ---------- angka (format id-ID) ----------
export const formatNumber = (value, maxFraction = 2, minFraction = 0) => {
  if (value === null || value === undefined || value === '') return '-';
  const n = Number(value);
  if (!Number.isFinite(n)) return '-';
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: minFraction, maximumFractionDigits: maxFraction }).format(n);
};

export const formatRupiah = (value, maxFraction = 2) => {
  const s = formatNumber(value, maxFraction, 0);
  return s === '-' ? s : `Rp ${s}`;
};

// Terima "6.333,48" (id-ID), "87.6" / "87,6" (desimal), "20.000" (ribuan). Kosong/invalid -> NaN.
export const parseDecimal = (input) => {
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  let s = String(input ?? '').trim().replace(/\s+/g, '');
  if (!s) return NaN;
  if (!/^-?[\d.,]+$/.test(s)) return NaN;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  if ((s.match(/\./g) || []).length > 1) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

export const decimals = (n) => {
  const s = String(n);
  if (s.includes('e-')) return Number(s.split('e-')[1]) + (s.split('e-')[0].split('.')[1] || '').length;
  return (s.split('.')[1] || '').length;
};

// ---------- persen (R2) ----------
export const validatePercent = (input) => {
  const n = parseDecimal(input);
  if (Number.isNaN(n)) return 'Isi angka persen';
  if (n < 0 || n > 100) return 'Persen harus 0–100';
  if (decimals(n) > 4) return 'Maksimal 4 desimal';
  return '';
};

export const PRICE_ELEMENTS = [
  { key: 'ppn', label: 'PPN', basis: 'harga dasar', defaultPct: 11 },
  { key: 'pbbkb', label: 'PBBKB', basis: 'harga dasar', defaultPct: 7.5 },
  { key: 'pph22', label: 'PPh22', basis: 'harga dasar', defaultPct: 0.3 },
  { key: 'oat', label: 'OAT', basis: 'Rp/liter, nilai diisi saat PO', defaultPct: null },
  { key: 'ppn_jasa', label: 'PPN Jasa', basis: 'dari OAT', defaultPct: 11 },
  { key: 'pph23', label: 'PPh23 (mengurangi)', basis: 'dari OAT', defaultPct: 2 },
  { key: 'iuran_migas', label: 'Iuran Migas', basis: 'harga dasar', defaultPct: 0.25 }
];

export const defaultPriceConfig = () => {
  const cfg = { use_rounding: false };
  PRICE_ELEMENTS.forEach((el) => {
    cfg[`use_${el.key}`] = false;
    if (el.defaultPct !== null) cfg[`${el.key}_pct`] = String(el.defaultPct).replace('.', ',');
  });
  return cfg;
};

export const resetPriceDefaults = (cfg) => {
  const base = defaultPriceConfig();
  const next = { ...cfg };
  PRICE_ELEMENTS.forEach((el) => {
    if (el.defaultPct !== null) next[`${el.key}_pct`] = base[`${el.key}_pct`];
  });
  return next;
};

export const isTrue = (v) => v === true || v === 1 || v === '1' || v === 'Y' || v === 'y' || v === 'true';

export const isAktif = (row) => isTrue(row?.aktif);

// Ringkas chip "PPN 11% · PBBKB 7,5% · Bulat"
export const priceChips = (row) => {
  const chips = [];
  PRICE_ELEMENTS.forEach((el) => {
    if (!isTrue(row?.[`use_${el.key}`])) return;
    if (el.defaultPct === null) chips.push(el.label);
    else chips.push(`${el.label} ${formatNumber(row?.[`${el.key}_pct`], 4)}%`);
  });
  chips.push(isTrue(row?.use_rounding) ? 'Bulat' : 'Tanpa bulat');
  return chips;
};

// Nilai form -> payload (flag boolean, persen angka)
export const priceConfigToPayload = (cfg) => {
  const out = { use_rounding: !!cfg.use_rounding };
  PRICE_ELEMENTS.forEach((el) => {
    const on = !!cfg[`use_${el.key}`];
    out[`use_${el.key}`] = on;
    if (el.defaultPct !== null) {
      const n = parseDecimal(cfg[`${el.key}_pct`]);
      out[`${el.key}_pct`] = Number.isNaN(n) ? el.defaultPct : n;
    }
  });
  return out;
};

export const priceConfigFromRow = (row) => {
  const cfg = defaultPriceConfig();
  if (!row) return cfg;
  cfg.use_rounding = isTrue(row.use_rounding);
  PRICE_ELEMENTS.forEach((el) => {
    cfg[`use_${el.key}`] = isTrue(row[`use_${el.key}`]);
    const raw = row[`${el.key}_pct`];
    if (el.defaultPct !== null && raw !== null && raw !== undefined && raw !== '') {
      cfg[`${el.key}_pct`] = String(Number(raw)).replace('.', ',');
    }
  });
  return cfg;
};

export const validatePriceConfig = (cfg) => {
  const errors = {};
  PRICE_ELEMENTS.forEach((el) => {
    if (el.defaultPct === null || !cfg[`use_${el.key}`]) return;
    const msg = validatePercent(cfg[`${el.key}_pct`]);
    if (msg) errors[`${el.key}_pct`] = msg;
  });
  return errors;
};

// ---------- kategori fuel rate ----------
export const categoryFromTipe = (tipe) => {
  const t = String(tipe || '').trim().toLowerCase();
  return t === 'dumptruck' || t === 'dump truck' || t === 'ad' ? 'DT' : 'HE';
};

export const rateFieldState = (kategori) => ({
  liter_per_jam: kategori === 'HE',
  liter_per_ritase: kategori === 'DT'
});

export const validateFuelRate = ({ model, kategori, liter_per_jam, liter_per_ritase }) => {
  const errors = {};
  if (!model) errors.model = 'Pilih model';
  if (kategori !== 'HE' && kategori !== 'DT') errors.kategori = 'Pilih kategori';
  if (kategori === 'HE') {
    const n = parseDecimal(liter_per_jam);
    if (!(n > 0)) errors.liter_per_jam = 'Liter/jam harus > 0';
  }
  if (kategori === 'DT') {
    const n = parseDecimal(liter_per_ritase);
    if (!(n > 0)) errors.liter_per_ritase = 'Liter/ritase harus > 0';
  }
  return errors;
};

// ---------- tangki: kalibrasi ----------
// Titik: [{cm, liter}] (nilai boleh string id-ID). Mengembalikan { rowErrors: {index: msg}, general }.
export const validateCalibration = (points, kapasitas) => {
  const rowErrors = {};
  let general = '';
  const list = Array.isArray(points) ? points : [];
  const cap = parseDecimal(kapasitas);
  if (list.length < 2) general = 'Minimal 2 titik kalibrasi';
  let prev = null;
  list.forEach((p, i) => {
    const cm = parseDecimal(p?.cm);
    const liter = parseDecimal(p?.liter);
    if (Number.isNaN(cm) || Number.isNaN(liter)) {
      rowErrors[i] = 'Isi cm dan liter';
      return;
    }
    if (cm < 0 || liter < 0) {
      rowErrors[i] = 'Tidak boleh negatif';
      return;
    }
    if (cap > 0 && liter > cap) {
      rowErrors[i] = `Liter melebihi kapasitas ${formatNumber(cap)}`;
      return;
    }
    if (prev && !(cm > prev.cm)) rowErrors[i] = 'cm harus lebih besar dari baris sebelumnya';
    else if (prev && !(liter > prev.liter)) rowErrors[i] = 'Liter harus lebih besar dari baris sebelumnya';
    prev = { cm, liter };
  });
  return { rowErrors, general, valid: !general && Object.keys(rowErrors).length === 0 };
};

// Tempel dari Excel: baris dipisah newline, kolom tab (juga ; atau spasi bila tidak ada tab).
export const parsePasteCalibration = (text) => {
  const rows = [];
  const skipped = [];
  String(text ?? '')
    .split(/\r?\n/)
    .forEach((line, idx) => {
      if (!line.trim()) return;
      const cells = line.includes('\t') ? line.split('\t') : line.split(/[;\s]+/);
      const clean = cells.map((c) => c.trim()).filter((c) => c !== '');
      const cm = parseDecimal(clean[0]);
      const liter = parseDecimal(clean[1]);
      if (clean.length < 2 || Number.isNaN(cm) || Number.isNaN(liter)) {
        skipped.push(idx + 1);
        return;
      }
      rows.push({ cm: String(cm).replace('.', ','), liter: String(liter).replace('.', ',') });
    });
  return { rows, skipped };
};

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Hitung liter dari cm (cermin kalkulator BE): LINEAR = cm × tera; TABEL = interpolasi linear,
// di atas titik terakhir = liter titik terakhir (dikunci), di bawah 0 = 0.
export const calcLiters = ({ metode, tera_per_cm, calibrations, kapasitas }, cmInput) => {
  const cm = parseDecimal(cmInput);
  if (Number.isNaN(cm)) return { ok: false, message: 'Isi tinggi (cm)' };
  if (cm <= 0) return { ok: true, liter: 0 };
  const cap = parseDecimal(kapasitas);
  if (metode === 'LINEAR') {
    const tera = parseDecimal(tera_per_cm);
    if (!(tera > 0)) return { ok: false, message: 'Tera/cm belum diisi' };
    let liter = round2(cm * tera);
    if (cap > 0) liter = Math.min(liter, cap);
    return { ok: true, liter };
  }
  const pts = (calibrations || [])
    .map((p) => ({ cm: parseDecimal(p.cm), liter: parseDecimal(p.liter) }))
    .filter((p) => !Number.isNaN(p.cm) && !Number.isNaN(p.liter))
    .sort((a, b) => a.cm - b.cm);
  if (pts.length < 2) return { ok: false, message: 'Minimal 2 titik kalibrasi' };
  const last = pts[pts.length - 1];
  if (cm >= last.cm) return { ok: true, liter: last.liter, clamped: cm > last.cm };
  let lo = { cm: 0, liter: 0 };
  let hi = pts[0];
  for (const p of pts) {
    if (p.cm <= cm) lo = p;
    if (p.cm > cm) {
      hi = p;
      break;
    }
  }
  const liter = hi.cm === lo.cm ? lo.liter : lo.liter + ((cm - lo.cm) * (hi.liter - lo.liter)) / (hi.cm - lo.cm);
  return { ok: true, liter: round2(liter), from: lo.cm, to: hi.cm };
};

// ---------- tangki: form ----------
export const validateTank = (form) => {
  const errors = {};
  if (!String(form.kode || '').trim()) errors.kode = 'Kode wajib diisi';
  if (!String(form.nama || '').trim()) errors.nama = 'Nama wajib diisi';
  const cap = parseDecimal(form.kapasitas_liter);
  if (!(cap > 0)) errors.kapasitas_liter = 'Kapasitas harus > 0';
  if (form.metode === 'LINEAR') {
    if (!(parseDecimal(form.tera_per_cm) > 0)) errors.tera_per_cm = 'Tera/cm harus > 0';
  } else {
    const v = validateCalibration(form.calibrations, form.kapasitas_liter);
    if (!v.valid) errors.calibrations = v;
  }
  return errors;
};

export const validatePartner = (form) => {
  const errors = {};
  if (!String(form.nama || '').trim()) errors.nama = 'Nama wajib diisi';
  return errors;
};

export const hasErrors = (errors) => Object.keys(errors || {}).length > 0;

// ---- Supplier = master Pemasok bertanda BBM (coakeu 21003) — FUEL-001 FIX-4 ----
export const BBM_COAKEU = '21003';
const coa = (o) => String(o?.coakeu ?? '').trim();

// 'bbm' (sudah BBM), 'unmarked' (kosong → perlu konfirmasi), 'other' (penanda akun lain → ditolak).
export const pemasokMarkStatus = (o) => {
  const c = coa(o);
  if (!c) return 'unmarked';
  return c === BBM_COAKEU ? 'bbm' : 'other';
};

export const pemasokOptionLabel = (o) => (o ? `${o.kode ? `${o.kode} — ` : ''}${o.nama || ''}` : '');

export const pemasokDisabledReason = (o) => (pemasokMarkStatus(o) === 'other' ? `Sudah bertanda akun ${coa(o)} (bukan BBM) — tidak bisa dipilih` : '');
