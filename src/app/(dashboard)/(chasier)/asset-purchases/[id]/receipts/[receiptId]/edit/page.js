import { redirect } from 'next/navigation';

// Penerimaan aset tidak dapat diubah (unit aset sudah dibentuk saat disimpan) — kembali ke daftar penerimaan.
export default function Page({ params }) { redirect(`/asset-purchases/${params.id}/receipts`); }
