// Util murni FUEL-008 Cabang (PRD-FUEL-008 v4). Tanpa React supaya bisa dites dengan node --test.
// KONTRAK BE ASLI (fixture test/fixtures/fuel-008-be-samples.json = evidence/fuel-008/samples.json BE 7fd92f5, byte-identik).
// Error: interceptor axios me-reject BODY langsung ({ diagnostic:{message,errors}, rows:{code}, ... }), bukan err.response.
import { formatNumber, formatRupiah, parseDecimal } from '../master/utils';
import { formatDate, todayWita } from '../purchase-orders/utils';
import { addDays, operationalDay } from '../soundings/utils';

export { formatNumber, formatRupiah, formatDate, operationalDay, addDays, todayWita };

export const BRANCH_PATH = '/fuel-management/branch';
export const BRANCH_NOT_SELECTED = 'CABANG_BELUM_DIPILIH';
export const BRANCH_FORBIDDEN = 'CABANG_TIDAK_DIIZINKAN';
export const NO_BRANCH_MESSAGE = 'Belum ada cabang yang diizinkan, hubungi admin';
export const NOT_SELECTED_MESSAGE = 'Cabang belum dipilih. Pilih cabang aktif di tab Cabang.';
export const DASH = '\u2014';
export const MINUS = '\u2212';
export const JOB_KEYS = ['Mining', 'Barging', 'Eksplorasi', 'Operation'];

const asList = (v) => (Array.isArray(v) ? v : Array.isArray(v?.data) ? v.data : Array.isArray(v?.rows) ? v.rows : []);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const isTrue = (v) => v === true || v === 1 || v === '1' || v === 'Y' || v === 'true';

// ---------- error (body langsung dari interceptor; juga bentuk axios {response:{data}}) ----------
const errBody = (err) => {
  const data = err?.response?.data;
  return isObj(data) && !(typeof Blob !== 'undefined' && data instanceof Blob) ? data : err;
};
export const errorCode = (err) => {
  const b = errBody(err);
  return String(b?.rows?.code || b?.diagnostic?.code || b?.code || '');
};
export const isBranchNotSelected = (err) => errorCode(err) === BRANCH_NOT_SELECTED;
export const isBranchForbidden = (err) => errorCode(err) === BRANCH_FORBIDDEN;
export const branchErrorMessage = (err, fallback = 'Gagal memproses data cabang') => {
  if (isBranchNotSelected(err)) return NOT_SELECTED_MESSAGE;
  const b = errBody(err);
  const msg = b?.diagnostic?.message || err?.diagnostic?.message || b?.message || err?.message;
  const detail = b?.diagnostic?.errors || err?.diagnostic?.errors;
  const first = isObj(detail) ? Object.values(detail).find((v) => typeof v === 'string') : '';
  if (!msg) return fallback;
  return first && first !== msg ? `${msg} (${first})` : String(msg);
};
export const branchFieldErrors = (err) => {
  const b = errBody(err);
  const src = b?.diagnostic?.errors || b?.errors || {};
  if (Array.isArray(src)) return Object.fromEntries(src.filter((e) => e?.field).map((e) => [e.field, e.message]));
  return isObj(src) ? Object.fromEntries(Object.entries(src).filter(([, v]) => typeof v === 'string')) : {};
};

// ---------- cabang aktif user (GET /branches/my) ----------
export const normalizeBranch = (b) => ({
  id: String(b?.id ?? b?.branch_id ?? ''),
  kode: b?.kode || '',
  nama: b?.nama || b?.kode || '',
  awalanPo: b?.awalan_po ?? b?.awalan ?? ''
});
export const branchLabel = (b) => (b ? `${b.nama}${b.awalanPo ? ` (awalan PO ${b.awalanPo})` : ''}` : '');

// BE: rows = { branch_id, cabang, semua_cabang, belum_dipilih, pesan, diizinkan:[{id,kode,nama,awalan_po,aktif}] }
export const normalizeMyBranches = (payload) => {
  const rows = isObj(payload?.rows) ? payload.rows : null;
  const branches = asList(rows?.diizinkan).map(normalizeBranch).filter((b) => b.id);
  const sel = rows ? rows.branch_id ?? rows.cabang?.id ?? null : null;
  const selectedId = sel !== null && sel !== undefined && branches.some((b) => b.id === String(sel)) ? String(sel) : null;
  return { branches, selectedId, none: branches.length === 0, all: isTrue(rows?.semua_cabang) };
};

// ---------- ringkasan cabang (GET /branches/:id/summary) ----------
const SONDING_TONE = { OK: 'success', SELISIH: 'error', BELUM: 'default' };
// BE: sonding_kemarin = { date_ops, status: OK|SELISIH|BELUM|null, liter_sonding, selisih, ada }
export const sondingStatus = (v) => {
  const s = String((isObj(v) ? v.status : v) ?? '').trim().toUpperCase();
  const key = s === 'OK' || s === 'SELISIH' ? s : 'BELUM';
  return { key, label: key === 'BELUM' ? 'Belum' : key, color: SONDING_TONE[key] };
};

export const fillPercent = (stok, kapasitas, persen) => {
  const p = num(persen);
  if (p !== null) return p;
  const s = num(stok);
  const k = num(kapasitas);
  return s !== null && k && k > 0 ? Math.round((s / k) * 1000) / 10 : null;
};

export const normalizeBranchSummary = (payload) => {
  if (!isObj(payload)) return { ok: false, message: '' };
  if (payload.diagnostic?.error) return { ok: false, message: payload.diagnostic.message || 'Gagal memuat ringkasan cabang' };
  const r = payload.rows;
  if (!isObj(r)) return { ok: false, message: 'Respons ringkasan cabang tidak dikenali' };
  const po = isObj(r.po_mtd) ? r.po_mtd : {};
  const poMenunggu = isObj(r.po_menunggu_mtd) ? r.po_menunggu_mtd : null;
  const keluar = isObj(r.solar_keluar_mtd) ? r.solar_keluar_mtd : {};
  const stok = isObj(r.stok_hari_ini) ? r.stok_hari_ini : {};
  const lookup = (k) => {
    const hit = Object.keys(keluar).find((x) => x.toLowerCase() === k.toLowerCase());
    return hit ? num(keluar[hit]) : null;
  };
  return {
    ok: true,
    branch: r.branch ? normalizeBranch(r.branch) : null,
    periode: isObj(r.mtd) ? r.mtd : {},
    tangki: num(r.tangki),
    po: { jumlah: num(po.jumlah), volume: num(po.volume), nilai: num(po.nilai), menunggu: num(po.menunggu) },
    poMenunggu: poMenunggu ? { jumlah: num(poMenunggu.jumlah), volume: num(poMenunggu.volume), nilai: num(poMenunggu.nilai) } : null,
    menunggu: { liter: num(r.menunggu_verifikasi_liter), jumlah: null }, // BE tidak mengirim jumlah penerimaan menunggu
    solarKeluar: JOB_KEYS.map((k) => ({ key: k, label: k, value: lookup(k) })),
    stokTotal: num(stok.total),
    tanks: asList(stok.per_tangki).map((t) => {
      const saldo = num(t.saldo);
      const kapasitas = num(t.kapasitas_liter);
      return {
        id: String(t.tank_id ?? t.id ?? t.kode),
        kode: t.kode || '',
        nama: t.nama || '',
        kapasitas,
        stok: saldo,
        persen: fillPercent(saldo, kapasitas, t.persen),
        minus: saldo !== null && saldo < 0,
        sonding: sondingStatus(t.sonding_kemarin)
      };
    })
  };
};

// ---------- format ----------
export const fmtL = (v, frac = 2) => {
  const n = num(v);
  if (n === null) return DASH;
  const t = formatNumber(Math.abs(n), frac, frac);
  return `${n < 0 ? MINUS : ''}${t}`;
};
export const fmtLiter = (v, frac = 2) => (num(v) === null ? DASH : `${fmtL(v, frac)} L`);
export const fmtInt = (v) => (num(v) === null ? DASH : formatNumber(v, 0, 0));
export const fmtRp = (v) => (num(v) === null ? DASH : formatRupiah(num(v), 0));
export const fmtPct = (v) => (num(v) === null ? DASH : formatNumber(v, 1, 1));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
// "MTD 01\u201306 Des 2026" dari periode BE {dari,sampai} (YYYY-MM-DD); kosong bila tidak ada.
export const mtdText = (p) => {
  const m1 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p?.dari || '');
  const m2 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p?.sampai || '');
  if (!m1 || !m2) return '';
  return `MTD ${m1[3]}\u2013${m2[3]} ${MONTHS[Number(m2[2]) - 1]} ${m2[1]}`;
};

// ---------- master cabang (Master Fuel \u203a Cabang) ----------
export const PREFIX_RE = /^\d{4}$/;
export const normalizeBranchRow = (r) => ({
  id: r?.id,
  kode: r?.kode || '',
  nama: r?.nama || '',
  awalanPo: String(r?.awalan_po ?? ''),
  addressId: r?.address_id ?? null,
  addressNama: r?.alamat_nama || '',
  tangki: num(r?.jumlah_tangki) ?? 0,
  user: num(r?.jumlah_user) ?? 0,
  aktif: isTrue(r?.aktif),
  // FUEL-ACC-001: PT pemilik solar; undefined = skrip database belum jalan (kolom disembunyikan)
  bisnisId: r?.bisnis_id,
  bisnisNama: r?.bisnis_nama || '',
  // awalan terkunci setelah ada PO memakai awalan itu (BE: awalan_terkunci / jumlah_po)
  locked: isTrue(r?.awalan_terkunci) || (num(r?.jumlah_po) ?? 0) > 0
});
export const EMPTY_BRANCH_FORM = { kode: '', nama: '', awalan_po: '', address_id: '', bisnis_id: '', aktif: true };
export const branchToForm = (row) => {
  const b = normalizeBranchRow(row);
  return { kode: b.kode, nama: b.nama, awalan_po: b.awalanPo, address_id: b.addressId ? String(b.addressId) : '', bisnis_id: b.bisnisId ? String(b.bisnisId) : '', aktif: b.aktif };
};
export const validateBranchForm = (f) => {
  const e = {};
  if (!String(f?.kode || '').trim()) e.kode = 'Kode wajib diisi';
  if (!String(f?.nama || '').trim()) e.nama = 'Nama cabang wajib diisi';
  if (!PREFIX_RE.test(String(f?.awalan_po || '').trim())) e.awalan_po = 'Awalan PO harus 4 digit angka';
  return e;
};
// Awalan yang terkunci tidak dikirim ulang (BE menolak perubahan setelah dipakai).
export const branchToPayload = (f, { locked = false, withBisnis = false } = {}) => {
  const out = {
    kode: String(f.kode).trim().toUpperCase(),
    nama: String(f.nama).trim(),
    address_id: f.address_id ? Number(f.address_id) : null,
    aktif: f.aktif ? 1 : 0
  };
  if (!locked) out.awalan_po = String(f.awalan_po).trim();
  if (withBisnis) out.bisnis_id = f.bisnis_id ? Number(f.bisnis_id) : null;
  return out;
};

// GET /branches/bisnis-options -> { siap, bisnis: [{ id, kode, nama, perusahaan }] }
export const normalizeBisnisOptions = (rows) => ({ ready: rows?.siap === true, list: asList(rows?.bisnis) });

export const normalizeBranchUsers = (payload) =>
  asList(payload?.rows?.users).map((u) => ({
    id: String(u.user_id),
    username: u.username || u.nama || '',
    role: u.usertype || '',
    all: isTrue(u.semua_cabang),
    checked: isTrue(u.diizinkan)
  }));

// ---------- pindah cabang tangki ----------
export const EMPTY_MOVE_FORM = (now = new Date()) => ({ tank_id: '', branch_id: '', tanggal_efektif: operationalDay(now), alasan: '' });
// tank = { id, branch_id } tangki terpilih. R2: tanggal efektif \u2265 hari operasional berjalan.
export const validateMove = (f, { tank = null, now = new Date() } = {}) => {
  const e = {};
  if (!f?.tank_id) e.tank_id = 'Pilih tangki';
  if (!f?.branch_id) e.branch_id = 'Pilih cabang tujuan';
  else if (tank && tank.branch_id !== null && tank.branch_id !== undefined && String(tank.branch_id) === String(f.branch_id)) e.branch_id = 'Cabang tujuan sama dengan cabang sekarang';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f?.tanggal_efektif || '')) e.tanggal_efektif = 'Isi tanggal efektif';
  else if (f.tanggal_efektif < operationalDay(now)) e.tanggal_efektif = 'Tanggal efektif tidak boleh sebelum hari operasional berjalan';
  if (!String(f?.alasan || '').trim()) e.alasan = 'Alasan wajib diisi';
  return e;
};
export const moveToPayload = (f) => ({ branch_id: Number(f.branch_id), tanggal_efektif: f.tanggal_efektif, alasan: String(f.alasan).trim() });

export const normalizeBranchHistory = (payload) =>
  asList(payload?.rows?.riwayat).map((h, i) => ({
    key: h.id ?? i,
    cabang: h.branch_nama || '',
    mulai: h.mulai || '',
    selesai: h.selesai || '',
    oleh: h.dibuat_oleh_nama || '',
    alasan: h.alasan || ''
  }));

// Pilihan tangki: label cabang + penanda lintas cabang (Transfer tujuan).
export const tankBranchInfo = (t) => ({ nama: t?.branch_nama || '', lintas: isTrue(t?.lintas_cabang) });

// ---------- filter cabang Laporan ----------
// reports/access rows.cabang = { semua_cabang, diizinkan:[{id,kode,nama,awalan_po,aktif}] } (kosong bila BE tidak mengirim).
// "Semua" di filter = semua cabang yang DIIZINKAN (BE yang menyaring), bukan semua cabang global.
export const reportBranchOptions = (accessRows) => asList(accessRows?.cabang?.diizinkan).map(normalizeBranch).filter((b) => b.id);

// ---------- pilihan tangki Transfer (GET /transfers/tank-options) ----------
// rows = { cabang_aktif, asal:[tank], tujuan:[tank + branch_nama + lintas_cabang] }
export const normalizeTransferTankOptions = (payload) => {
  const r = isObj(payload?.rows) ? payload.rows : {};
  return { asal: asList(r.asal), tujuan: asList(r.tujuan) };
};

export { parseDecimal };
