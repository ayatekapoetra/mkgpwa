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
/** Instruksi pembayaran aset (PRD v1.1). */
export const PAYEE_TYPES = ['FINANCING_PROVIDER', 'VENDOR', 'NOTARY', 'BROKER', 'TAX_AUTHORITY', 'APPRAISER', 'INSURANCE_PROVIDER', 'OTHER'];
/** Penerima yang dipilih dari Master Pihak Pembiayaan; selain ini nama diketik manual. */
export const MASTER_PAYEE_TYPES = ['FINANCING_PROVIDER', 'VENDOR', 'INSURANCE_PROVIDER'];
export const CONTRACT_PURPOSES = ['INSTALLMENT', 'EARLY_SETTLEMENT', 'BUYOUT'];
export const NON_CONTRACT_PURPOSES = ['DOWN_PAYMENT', 'BOOKING_FEE', 'TAX', 'LEGAL_FEE', 'BROKER_FEE', 'APPRAISAL_FEE', 'INSURANCE', 'OTHER'];
export const PAYMENT_CHANNELS = ['TRANSFER', 'GIRO', 'CASH', 'VIRTUAL_ACCOUNT', 'AUTO_DEBIT', 'OTHER'];
export const ALLOCATION_TYPES = ['PRINCIPAL', 'INTEREST', 'INSURANCE', 'ADMINISTRATION', 'PENALTY', 'OTHER'];
export const CURRENCIES = ['IDR', 'USD', 'EUR', 'SGD', 'JPY', 'CNY', 'AUD'];

export const labels = {
  VEHICLE: 'Kendaraan', HEAVY_EQUIPMENT: 'Alat berat', PROPERTY: 'Properti', OTHER: 'Lainnya', NEW: 'Baru', USED: 'Bekas',
  CASH: 'Tunai', VENDOR_CREDIT: 'Kredit vendor', BANK_LOAN: 'Pinjaman bank', MULTIFINANCE: 'Multifinance',
  FINANCE_LEASE: 'Finance lease', OPERATING_LEASE: 'Operating lease', COMPANY_OWNED: 'Milik perusahaan', SGU: 'Sewa guna usaha',
  FLAT: 'Flat', EFFECTIVE: 'Efektif (menurun)', ANNUITY: 'Anuitas (angsuran tetap)', CUSTOM_SCHEDULE: 'Sesuai tabel leasing (upload)', BANK: 'Bank', LEASING: 'Leasing',
  PROCUREMENT: 'Pengadaan', CONTRACTED: 'Terkontrak', IN_APPROVAL: 'Dalam approval', APPROVED: 'Disetujui',
  // Instruksi pembayaran aset
  VENDOR: 'Vendor', FINANCING_PROVIDER: 'Leasing / pihak pembiayaan', NOTARY: 'Notaris', BROKER: 'Broker', TAX_AUTHORITY: 'Kantor pajak',
  APPRAISER: 'Penilai (appraisal)', INSURANCE_PROVIDER: 'Perusahaan asuransi',
  BOOKING_FEE: 'Tanda jadi (booking fee)', DOWN_PAYMENT: 'Uang muka (DP)', INSTALLMENT: 'Angsuran', EARLY_SETTLEMENT: 'Pelunasan dipercepat',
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
export const money = (value, currency = 'IDR') => new Intl.NumberFormat('id-ID', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(value || 0));
export const date = (value) => {
  if (!value) return '-';
  const parsed = moment(value);
  return parsed.isValid() ? parsed.format('DD MMM YYYY') : '-';
};
export const rowValue = (row, ...keys) => keys.map((key) => row?.[key]).find((value) => value !== undefined && value !== null && value !== '') ?? '-';
