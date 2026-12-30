// Turns a Work Order API error into a toast a user can act on: which action failed (title),
// why and what to do next (message), plus technical detail/code for the IT team when present.
// axiosServices rejects with the response body ({ diagnostic, rows }) for HTTP errors, and with an
// Error/AxiosError for network problems, so both shapes are read here.

export const WO_ERROR_TOAST_MS = 12000;

const NETWORK_MESSAGE = 'Tidak dapat terhubung ke server, sehingga perubahan belum tersimpan. Periksa koneksi internet lalu coba lagi.';
const UNKNOWN_MESSAGE = 'Terjadi kesalahan dan perubahan belum tersimpan. Coba lagi beberapa saat; jika berulang, hubungi tim IT.';

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * @returns {{ title: string, message: string, code: string|null }}
 */
export function describeWorkOrderError(error, fallbackTitle = 'Gagal memproses work order') {
  const diagnostic = error?.diagnostic || error?.response?.data?.diagnostic || null;
  const code = text(diagnostic?.code) || null;
  const detail = text(diagnostic?.detail);
  let message = text(diagnostic?.message) || text(error?.response?.data?.message) || text(error?.message);

  if (message === 'Network Error') message = NETWORK_MESSAGE;

  const lines = [message || UNKNOWN_MESSAGE];
  if (detail && detail !== message) lines.push('', `Detail teknis: ${detail}`);
  if (code) lines.push(`Kode: ${code}`);
  return { title: fallbackTitle, message: lines.join('\n'), code };
}
