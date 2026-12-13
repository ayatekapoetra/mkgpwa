// Turns a Pengajuan Dana API error ({ success, code, message, error }) into a toast a user can act on.
// The backend `message` is only the generic action label ("Gagal verify pengajuan dana"); the cause
// lives in `error` and `code`.

const TECHNICAL_TEAM = 'Hubungi tim IT.';

export const PD_ERROR_GUIDES = {
  PD_V4_POLICY_UNAVAILABLE: {
    title: 'Aplikasi Akunting (mkgkeu) tidak dapat dihubungi',
    explanation: 'Aturan akunting Pengajuan Dana wajib diambil dari mkgkeu, tetapi mkgkeu tidak merespons. Verifikasi dibatalkan dan tidak ada data yang berubah.',
    action: 'Coba lagi beberapa saat. Jika tetap gagal, hubungi tim IT untuk memastikan mkgkeu berjalan dan koneksi ke mkgkeu (alamat API & token) sudah benar.'
  },
  PD_V4_POLICY_NOT_CONFIGURED: {
    title: 'Aturan akunting belum disetujui',
    explanation: 'Aturan akunting Pengajuan Dana untuk perusahaan ini belum disetujui di aplikasi Akunting (mkgkeu).',
    action: 'Hubungi tim Akunting untuk menyetujui aturan Pengajuan Dana di mkgkeu, lalu ulangi verifikasi.'
  },
  PD_V4_POLICY_SCOPE_FORBIDDEN: {
    title: 'Permintaan ditolak aplikasi Akunting',
    explanation: 'mkgkeu menolak permintaan untuk perusahaan/instance ini.',
    action: 'Hubungi tim IT: identitas instance di aplikasi ini dan di mkgkeu harus sama.'
  },
  PD_WALLET_REQUIRED: {
    title: 'Sumber dana belum dipilih',
    explanation: 'Pembayaran belum memiliki kas atau rekening bank sebagai sumber dana.',
    action: 'Pilih kas/bank sumber dana pada pengajuan, lalu ulangi.'
  },
  UNSUPPORTED_FINANCIAL_SCOPE: {
    title: 'Transaksi belum didukung pencatatan otomatis',
    explanation: 'Pengajuan memuat komponen yang belum didukung integrasi akunting, misalnya potongan pajak (PPh) atau mata uang selain IDR.',
    action: 'Hubungi tim Akunting untuk penanganan manual.'
  },
  VERIFIED_PD_REQUIRED: {
    title: 'Pengajuan belum diverifikasi',
    explanation: 'Proses ini hanya bisa dijalankan untuk pengajuan yang sudah diverifikasi.',
    action: 'Verifikasi pengajuan terlebih dahulu, lalu ulangi.'
  },
  ROUTE_NOT_AUTHORIZED: {
    title: 'Jalur pencatatan akunting belum diotorisasi',
    explanation: 'Dokumen ini belum memiliki jalur pencatatan akunting yang disetujui.',
    action: TECHNICAL_TEAM
  },
  PD_SOURCE_IDENTITY_REQUIRED: {
    title: 'Konfigurasi integrasi akunting belum lengkap',
    explanation: 'Identitas sumber integrasi Pengajuan Dana belum diatur di server.',
    action: TECHNICAL_TEAM
  },
  UNSUPPORTED_PD_SCHEMA_VERSION: {
    title: 'Konfigurasi integrasi akunting tidak valid',
    explanation: 'Versi skema Pengajuan Dana di server tidak didukung.',
    action: TECHNICAL_TEAM
  }
};

// Long explanations need more reading time than the default 5-second toast.
export const PD_ERROR_TOAST_MS = 15000;

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * @returns {{ title: string, message: string, code: string|null }}
 */
export function describePengajuanDanaError(error, fallbackTitle = 'Gagal memproses aksi') {
  const code = text(error?.code) || text(error?.response?.data?.code) || null;
  const label = text(error?.message) || text(error?.response?.data?.message);
  const cause = text(error?.error) || text(error?.response?.data?.error);
  const guide = code ? PD_ERROR_GUIDES[code] : null;
  // Builder errors carry only their code as `error`; it adds nothing beyond the code line.
  const detail = cause && cause !== code ? cause : '';

  if (guide) {
    const lines = [guide.explanation, guide.action];
    if (detail) lines.push('', `Detail teknis: ${detail}`);
    lines.push(`Kode: ${code}`);
    return { title: guide.title, message: lines.join('\n'), code };
  }

  // Only a message (network timeout, simple validation): it is the explanation itself.
  if (!detail && !code) {
    return { title: fallbackTitle, message: label || 'Terjadi kesalahan. Coba lagi beberapa saat; jika berulang hubungi tim IT.', code: null };
  }

  const lines = [];
  if (detail) lines.push(detail);
  if (code) lines.push(`Kode: ${code}`);
  return { title: label || fallbackTitle, message: lines.join('\n'), code };
}
