// ==============================|| BASE URL FILE (FOTO / LAMPIRAN) ||============================== //
//
// Selama S3 AWS tidak dapat diakses, file dibaca dari BE (apinext): BE menyajikan file di
// public/backup dan mengalihkan file lama ke CDN, dengan path yang sama seperti CDN.
// Setelah S3 pulih, set NEXT_PUBLIC_FILE_BASE_URL=https://cdn.makkuragatama.id lalu build ulang
// (variabel NEXT_PUBLIC_* ditanam saat build).

export const FILE_BASE_URL = (process.env.NEXT_PUBLIC_FILE_BASE_URL || 'https://apinext.makkuragatama.id').replace(/\/+$/, '');
