import moment from 'moment';

export const ASSET_TYPES = ['VEHICLE', 'HEAVY_EQUIPMENT', 'PROPERTY', 'OTHER'];
// MULTIFINANCE bukan lagi skema pembiayaan (label tetap ada untuk data lama).
export const FINANCING_TYPES = ['CASH', 'VENDOR_CREDIT', 'BANK_LOAN', 'FINANCE_LEASE', 'OPERATING_LEASE', 'OTHER'];
export const OWNERSHIP_SCHEMES = ['COMPANY_OWNED', 'SGU'];
/** PRD v1.1 #12 — skema yang memerlukan kontrak pembiayaan & metode bunga kontrak. */
export const FINANCED_TYPES = ['BANK_LOAN', 'FINANCE_LEASE', 'OPERATING_LEASE', 'OTHER'];
export const INTEREST_METHODS = ['FLAT', 'EFFECTIVE', 'ANNUITY'];
export const PROVIDER_TYPES = ['BANK', 'LEASING', 'OTHER'];
/** Skema yang hanya boleh dengan kepemilikan SGU (Milik perusahaan dinonaktifkan). */
export const SGU_ONLY_FINANCING_TYPES = ['FINANCE_LEASE'];
export const isOwnershipDisabled = (financingType, scheme) => SGU_ONLY_FINANCING_TYPES.includes(financingType) && scheme !== 'SGU';
export const ownershipFor = (financingType, scheme) => (SGU_ONLY_FINANCING_TYPES.includes(financingType) ? 'SGU' : scheme);
export const ASSET_CONDITIONS = ['NEW', 'USED'];
/**
 * Kelompok aset akuntansi — sama dengan AssetPurchasePolicy.ASSET_GROUPS (be) & master Kelompok Aset mkgkeu
 * (akun aset/akumulasi/beban + umur manfaat). Unit milik leasing memakai varian SGU kelompoknya.
 */
export const ASSET_GROUPS = [
  { value: 'JAKRO', label: 'Peralatan Jakro' },
  { value: 'HEAVY_EQUIPMENT', label: 'Peralatan (Alat Berat dan sejenisnya)' },
  { value: 'PRODUCTION_VEHICLE', label: 'Kendaraan Produksi (DT & sejenisnya)' },
  { value: 'OPERATIONAL_VEHICLE', label: 'Kendaraan Operasional' },
  { value: 'OFFICE_WORKSHOP', label: 'Peralatan Kantor dan Workshop' },
  { value: 'BUILDING_INFRA', label: 'Peralatan Bangunan dan Infrastruktur lainnya' }
];
/** Kategori pengajuan selain kelompok aset (properti & lainnya: tidak otomatis berkelompok). */
export const OTHER_CATEGORIES = [{ value: 'LAND', label: 'Tanah' }, { value: 'BUILDING', label: 'Bangunan' }, { value: 'OTHER', label: 'Lainnya' }];
const LEGACY_CATEGORY_GROUP = {
  MINING_EQUIPMENT: 'HEAVY_EQUIPMENT', PRODUCTION_EQUIPMENT: 'HEAVY_EQUIPMENT', VEHICLE_TRUCK: 'PRODUCTION_VEHICLE',
  VEHICLE_CAR: 'OPERATIONAL_VEHICLE', VEHICLE_MOTORCYCLE: 'OPERATIONAL_VEHICLE', IT_HARDWARE: 'OFFICE_WORKSHOP',
  IT_NETWORK: 'OFFICE_WORKSHOP', OFFICE_EQUIPMENT: 'OFFICE_WORKSHOP', OFFICE_FURNITURE: 'OFFICE_WORKSHOP', SAFETY_EQUIPMENT: 'OFFICE_WORKSHOP'
};
export const assetGroupLabel = (code) => (ASSET_GROUPS.find((group) => group.value === code) || {}).label || null;
export const assetGroupOf = (code) => {
  const value = String(code || '').trim().toUpperCase();
  if (ASSET_GROUPS.some((group) => group.value === value)) return value;
  return LEGACY_CATEGORY_GROUP[value] || null;
};
/** Kelompok efektif unit: pilihan di unit, atau turunan kategori item/pengajuan (sama dengan backend). */
export const unitAssetGroup = (unit, item = {}, purchase = {}) => assetGroupOf(unit.asset_group_code) || assetGroupOf(item.category_code || purchase.category_code);
/** Properti & komponen tidak disusutkan tidak wajib kelompok aset. */
export const unitNeedsGroup = (unit, item = {}, purchase = {}) => (item.asset_type || purchase.asset_type) !== 'PROPERTY' && !(Number(unit.non_depreciable) === 1 || unit.non_depreciable === true);
/** Instruksi pembayaran aset (PRD v1.1). */
export const PAYEE_TYPES = ['FINANCING_PROVIDER', 'VENDOR', 'NOTARY', 'BROKER', 'TAX_AUTHORITY', 'APPRAISER', 'INSURANCE_PROVIDER', 'OTHER'];
/** Penerima yang dipilih dari Master Pihak Pembiayaan; selain ini nama diketik manual. */
export const MASTER_PAYEE_TYPES = ['FINANCING_PROVIDER', 'VENDOR', 'INSURANCE_PROVIDER'];
/** INITIAL_PAYMENT = pembayaran awal kontrak: DP + biaya admin & asuransi (+ angsuran ke-1) dalam satu transfer. */
export const CONTRACT_PURPOSES = ['INSTALLMENT', 'INITIAL_PAYMENT', 'EARLY_SETTLEMENT', 'BUYOUT'];
export const NON_CONTRACT_PURPOSES = ['DOWN_PAYMENT', 'BOOKING_FEE', 'TAX', 'LEGAL_FEE', 'BROKER_FEE', 'APPRAISAL_FEE', 'INSURANCE', 'OTHER'];
export const PAYMENT_CHANNELS = ['TRANSFER', 'GIRO', 'CASH', 'VIRTUAL_ACCOUNT', 'AUTO_DEBIT', 'OTHER'];
export const ALLOCATION_TYPES = ['PRINCIPAL', 'INTEREST', 'INSURANCE', 'ADMINISTRATION', 'PENALTY', 'OTHER'];
export const CURRENCIES = ['IDR', 'USD', 'EUR', 'SGD', 'JPY', 'CNY', 'AUD'];

export const labels = {
  VEHICLE: 'Kendaraan', HEAVY_EQUIPMENT: 'Alat berat', PROPERTY: 'Properti', OTHER: 'Lainnya', NEW: 'Baru', USED: 'Bekas',
  CASH: 'Tunai', VENDOR_CREDIT: 'Kredit vendor', BANK_LOAN: 'Pinjaman bank', MULTIFINANCE: 'Multifinance',
  FINANCE_LEASE: 'Finance lease', OPERATING_LEASE: 'Multiguna/Investasi', COMPANY_OWNED: 'Milik perusahaan', SGU: 'Sewa guna usaha',
  FLAT: 'Flat', EFFECTIVE: 'Efektif (menurun)', ANNUITY: 'Anuitas (angsuran tetap)', CUSTOM_SCHEDULE: 'Sesuai tabel leasing (upload)', BANK: 'Bank', LEASING: 'Leasing',
  PROCUREMENT: 'Pengadaan', CONTRACTED: 'Terkontrak', IN_APPROVAL: 'Dalam approval', APPROVED: 'Disetujui',
  // Instruksi pembayaran aset
  VENDOR: 'Vendor', FINANCING_PROVIDER: 'Leasing / pihak pembiayaan', NOTARY: 'Notaris', BROKER: 'Broker', TAX_AUTHORITY: 'Kantor pajak',
  APPRAISER: 'Penilai (appraisal)', INSURANCE_PROVIDER: 'Perusahaan asuransi',
  BOOKING_FEE: 'Tanda jadi (booking fee)', DOWN_PAYMENT: 'Uang muka (DP)', INSTALLMENT: 'Angsuran', INITIAL_PAYMENT: 'Pembayaran awal (DP, biaya, angsuran ke-1)', EARLY_SETTLEMENT: 'Pelunasan dipercepat',
  BUYOUT: 'Buyout (opsi beli)', TAX: 'Pajak', LEGAL_FEE: 'Biaya legal / notaris', BROKER_FEE: 'Fee broker', APPRAISAL_FEE: 'Biaya appraisal', INSURANCE: 'Asuransi',
  TRANSFER: 'Transfer bank', GIRO: 'Giro', VIRTUAL_ACCOUNT: 'Virtual account', AUTO_DEBIT: 'Auto debit',
  PRINCIPAL: 'Pokok', INTEREST: 'Bunga', ADMINISTRATION: 'Administrasi', PENALTY: 'Denda',
  SCHEDULED: 'Terjadwal', DUE: 'Jatuh tempo', OVERDUE: 'Terlambat', PARTIALLY_PAID: 'Dibayar sebagian', PAID: 'Lunas', RESTRUCTURED: 'Direstrukturisasi',
  SUBMITTED: 'Diajukan', EXECUTED: 'Dieksekusi', VOIDED: 'Dibatalkan', REVERSED: 'Direversal',
  // Giro aset
  PAYMENT: 'Giro pembayaran', COLLATERAL: 'Giro jaminan', ISSUED: 'Diterbitkan', HANDED_OVER: 'Diserahkan', HELD_AS_COLLATERAL: 'Ditahan sebagai jaminan',
  PRESENTED: 'Diajukan ke bank', CLEARED: 'Cair', BOUNCED: 'Ditolak bank', RETURN_REQUESTED: 'Minta pengembalian', RETURNED: 'Dikembalikan',
  // Penerimaan aset
  ACCEPTED: 'Diterima', PARTIALLY_ACCEPTED: 'Diterima sebagian', REJECTED: 'Ditolak', PASSED: 'Lulus', PASSED_WITH_CONDITIONS: 'Lulus dengan catatan', FAILED: 'Tidak lulus', NOT_APPLICABLE: 'Tidak diperiksa', CAPITALIZATION_PENDING: 'Menunggu kapitalisasi', COMPLETED: 'Selesai', CANCELLED: 'Dibatalkan',
  EXECUTION_NOTIFIED: 'Eksekusi diberitahukan', EXECUTION_APPROVED: 'Eksekusi disetujui', DESTROYED: 'Dimusnahkan', VERIFIED: 'Terverifikasi'
};

export const statusColor = (status = '') => {
  if (['ACTIVE', 'APPROVED', 'ACCEPTED', 'COMPLETED', 'EXECUTED', 'VERIFIED', 'POSTED', 'PAID', 'CLEARED'].includes(status)) return 'success';
  if (['REJECTED', 'FAILED', 'VOIDED', 'CANCELLED', 'DEFAULTED', 'BOUNCED', 'OVERDUE'].includes(status)) return 'error';
  if (['DRAFT', 'RETURNED', 'SCHEDULED'].includes(status)) return 'default';
  if (['DP_PENDING', 'PAYMENT_IN_PROCESS', 'PARTIALLY_PAID', 'INSPECTION_PENDING'].includes(status)) return 'warning';
  return 'info';
};

export const humanize = (value) => labels[value] || String(value || '-').replaceAll('_', ' ').toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
/**
 * Pembulatan ke atas ke rupiah penuh (407.576.999,14 → 407.577.000). Dibulatkan ke sen dulu agar sisa float
 * (mis. 300000000.0000001) tidak ikut naik; nilai negatif dibulatkan menjauhi nol (−0,14 → −1).
 */
export const ceilRupiah = (value) => {
  const cents = Math.round(Number(value || 0) * 100);
  const whole = Math.ceil(Math.abs(cents) / 100);
  return cents < 0 ? -whole : whole;
};
/** Rupiah tampil tanpa sen, dibulatkan ke atas; mata uang lain tetap 2 desimal. Data tersimpan tidak berubah. */
export const money = (value, currency = 'IDR') => (currency === 'IDR'
  ? new Intl.NumberFormat('id-ID', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(ceilRupiah(value))
  : new Intl.NumberFormat('id-ID', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(value || 0)));
export const date = (value) => {
  if (!value) return '-';
  const parsed = moment(value);
  return parsed.isValid() ? parsed.format('DD MMM YYYY') : '-';
};
export const rowValue = (row, ...keys) => keys.map((key) => row?.[key]).find((value) => value !== undefined && value !== null && value !== '') ?? '-';
