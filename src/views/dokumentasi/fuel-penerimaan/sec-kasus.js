"use client";

import { Bullets, Calc, CaseCard, DocSection, DocTable, P } from "../components";

export function SecKasus() {
  return (
    <DocSection id="kasus" number="7" title="Contoh kasus" intro="Supplier, nomor, tangki, dan angka di bawah ini rekaan. Tangki TK-01 memakai tera 150 L per cm dan toleransi 0,3%.">
      <CaseCard id="kasus-1" number="1" title="Solar datang dan selisihnya wajar" tags={["Verifikasi"]}
        situation="Truk membawa 8.000 L sesuai surat jalan. Tangki diukur 80 cm sebelum bongkar dan 133,2 cm sesudahnya. Tidak ada unit yang diisi selama bongkar.">
        <Calc rows={[
          ["Sonding akhir 133,2 cm", "19.980 L"],
          ["Sonding awal 80 cm", "− 12.000 L", { minus: true }],
          ["Total masuk", "7.980 L", { bold: true }],
          ["Selisih vs surat jalan", "−20 L (−0,25%)"],
        ]} />
        <Bullets items={[
          "Toleransinya 24 L, jadi kekurangan 20 L masih wajar. Baris Tambahan diperlukan tidak muncul.",
          "Verifikator klik [[Verifikasi]]. Stok TK-01 bertambah 7.980 L, bukan 8.000 L.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-2" number="2" title="Kiriman kurang melebihi toleransi" tags={["Tambahan diperlukan", "BAST"]}
        situation="Surat jalan 8.000 L. Tangki diukur 80 cm sebelum bongkar dan 132,8 cm sesudahnya, jadi yang masuk 7.920 L.">
        <Bullets items={[
          "Selisihnya −80 L (−1,00%) dan berwarna merah. Rincian menampilkan Toleransi 24 L dan Tambahan diperlukan 56 L.",
          "Petugas mengukur ulang dan memastikan tidak ada unit yang diisi saat bongkar. Angkanya tetap sama, lalu penerimaan diajukan beserta fotonya.",
          "Verifikator membicarakan kekurangan 56 L dengan supplier atau transportir, lalu memverifikasi. Stok bertambah 7.920 L.",
          "BAST diunduh dengan pilihan **Sesuai aktual + toleransi**, sehingga jumlahnya 7.944 L.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-3" number="3" title="Satu PO datang dua kali" tags={["Diterima sebagian", "Tutup PO"]}
        situation="PO 1200-270012 memesan 16.000 L. Supplier mengirim dua truk, tanggal 5 dan 12 Februari, masing-masing dengan surat jalan 8.000 L.">
        <DocTable dense
          columns={[{ key: "tgl", label: "Kedatangan" }, { key: "masuk", label: "Total masuk", align: "right", mono: true }, { key: "jumlah", label: "Jumlah terverifikasi", align: "right", mono: true }, { key: "sisa", label: "Sisa PO", align: "right", mono: true }, { key: "status", label: "Status PO" }]}
          rows={[
            { tgl: "5 Februari, TR-2702-0003", masuk: "7.980 L", jumlah: "7.980 L", sisa: "8.020 L", status: "Diterima sebagian" },
            { tgl: "12 Februari, TR-2702-0009", masuk: "7.990 L", jumlah: "15.970 L", sisa: "30 L", status: "Diterima sebagian" },
          ]} />
        <Bullets items={[
          "Buat dua penerimaan dengan PO yang sama. Setiap penerimaan memakai surat jalan dan ukuran tangkinya sendiri.",
          "Semua truk sudah datang, tetapi status PO tetap **Diterima sebagian** karena 15.970 L masih di bawah 16.000 L.",
          "Setelah kedua penerimaan terverifikasi, verifikator klik [[Tutup PO (alasan)]] dengan alasan \"Semua kiriman sudah datang, sisa 30 L adalah selisih ukur\". PO tidak lagi muncul sebagai Dalam perjalanan.",
        ]} />
      </CaseCard>

      <CaseCard id="kasus-4" number="4" title="Salah ketik sonding, baru ketahuan setelah diverifikasi" tags={["Batal Verifikasi"]}
        situation="Sonding akhir TR-2702-0003 tertulis 143,2 cm, padahal di foto 133,2 cm. Karena beda 10 cm, stok TK-01 kelebihan 1.500 L.">
        <Bullets ordered items={[
          "Verifikator membuka penerimaan, klik [[Batal Verifikasi]], dan menulis alasannya. Stok TK-01 berkurang 9.480 L dan status kembali Menunggu verifikasi.",
          "Verifikator klik [[Tolak]] dengan alasan \"Sonding akhir seharusnya 133,2 cm\", karena angka sonding hanya bisa diubah petugas.",
          "Petugas klik [[Edit]], mengganti 143,2 menjadi 133,2, lalu mengajukan lagi.",
          "Verifikator memverifikasi. Stok TK-01 bertambah 7.980 L pada tanggal terima semula.",
        ]} />
        <P>Lakukan ini sebelum PO ditutup, sebelum tangki diopname, dan sebelum penerimaannya ditagihkan di Invoice Masukan.</P>
      </CaseCard>

      <CaseCard id="kasus-5" number="5" title="Salah memilih PO" tags={["Tolak", "Buat baru"]}
        situation="Solar dari PO 1200-270014 tercatat memakai PO 1200-270012. Penerimaannya masih Menunggu verifikasi.">
        <Bullets items={[
          "Verifikator klik [[Tolak]] dengan alasan \"PO salah, seharusnya 1200-270014\".",
          "Petugas membuat penerimaan baru dengan PO yang benar. Semua angka lainnya sama.",
          "Penerimaan lama dibiarkan berstatus Ditolak. Penerimaan itu tidak dihitung di stok, sisa PO, opname, maupun tutup bulan.",
        ]} />
      </CaseCard>
    </DocSection>
  );
}
