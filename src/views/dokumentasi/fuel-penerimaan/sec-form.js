"use client";

import FormGuide from "../FormGuide";
import { Callout, DocSection, DocTable, P, Steps, SubTitle } from "../components";
import { FORMS } from "./data";

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-daftar">4.1 Daftar penerimaan</SubTitle>
      <P>Daftar menampilkan penerimaan di cabang yang sedang Anda buka, dari tanggal terima terbaru.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 230 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "Dalam perjalanan", arti: "Jumlah PO disetujui yang masih punya sisa dan belum ditutup, beserta liter yang belum datang." },
          { bagian: "Menunggu verifikasi", arti: "Jumlah PO dan liter dari penerimaan yang sudah diajukan tetapi belum diperiksa." },
          { bagian: "Kotak cari", arti: "Mencari nomor penerimaan (TR), nomor PO, nomor plat, atau nama supplier." },
          { bagian: "Filter Status dan Tangki", arti: "Menampilkan satu status atau satu tangki saja." },
          { bagian: "Filter Bulan", arti: "Saat ini belum menyaring daftar: penerimaan bulan lain tetap tampil. Pakai kotak cari atau filter Status." },
          { bagian: "Order (L)", arti: "Jumlah liter yang dipesan di PO." },
          { bagian: "Sisa (L)", arti: "Sisa PO setelah kedatangan di baris itu. Draft dan yang masih menunggu sudah dihitung, yang ditolak tidak." },
          { bagian: "Masuk (L)", arti: "Total masuk dari hasil ukur tangki." },
          { bagian: "Selisih", arti: "Liter masuk dikurangi liter surat jalan. Arti warnanya ada di [bagian 6.3](doc:#hitung-selisih)." },
          { bagian: "Aksi", arti: "[[Lihat]] membuka rincian. [[Edit]] tampil untuk Draft dan Ditolak bila Anda punya hak akses Ubah." },
        ]} />

      <SubTitle id="form-tambah">4.2 Mengisi form Terima Solar</SubTitle>
      <FormGuide id="tambah" form={FORMS.tambah} />
      <DocTable
        columns={[{ key: "tombol", label: "Tombol", width: 190 }, { key: "hasil", label: "Yang terjadi" }]}
        rows={[
          { tombol: "[[Simpan Draft]]", hasil: "Penerimaan dan lampirannya tersimpan, lalu mendapat nomor seperti TR-2702-0003. Isinya masih bisa diubah dan belum masuk antrean verifikator." },
          { tombol: "[[Ajukan Verifikasi]]", hasil: "Penerimaan tersimpan, lampiran diunggah, lalu statusnya menjadi Menunggu verifikasi. Isian dan lampiran terkunci." },
        ]} />

      <SubTitle id="form-edit">4.3 Mengubah draft atau penerimaan yang ditolak</SubTitle>
      <P>Klik [[Edit]] di daftar atau di rincian. Isiannya sama dengan form di atas, kecuali PO yang terkunci. Untuk penerimaan yang ditolak, alasan penolakan tampil di atas form. Setelah diperbaiki, klik [[Ajukan Verifikasi]] lagi.</P>

      <SubTitle id="form-rincian">4.4 Membaca rincian penerimaan</SubTitle>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 230 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { bagian: "Toleransi …% × SJ dan Tambahan diperlukan", arti: "Hanya tampil bila kiriman kurang melebihi toleransi. Lihat [bagian 6.3](doc:#hitung-selisih)." },
          { bagian: "Lampiran", arti: "[[Lihat]] membuka foto atau PDF di tab baru, [[Unduh]] menyimpannya." },
          { bagian: "Kartu PO", arti: "Qty PO, liter terverifikasi, liter yang menunggu, sisa, dan semua kedatangan PO itu. Sisa di sini hanya dikurangi yang sudah terverifikasi." },
          { bagian: "Riwayat", arti: "Siapa membuat, mengubah, mengajukan, memverifikasi, menolak, atau membatalkan, lengkap dengan waktu dan alasannya." },
          { bagian: "Status jurnal di samping status", arti: "Tampil untuk penerimaan yang diverifikasi sejak integrasi akuntansi dinyalakan. Artinya ada di [bagian 6.6](doc:#hitung-akuntansi)." },
        ]} />

      <SubTitle id="form-verifikasi">4.5 Memverifikasi</SubTitle>
      <FormGuide id="verifikasi" form={FORMS.verifikasi} />

      <SubTitle id="form-tolak">4.6 Menolak</SubTitle>
      <FormGuide id="tolak" form={FORMS.tolak} />

      <SubTitle id="form-batal">4.7 Membatalkan verifikasi</SubTitle>
      <FormGuide id="batal" form={FORMS.batal} />

      <SubTitle id="form-tutup">4.8 Menutup PO</SubTitle>
      <P>Tutup PO bila supplier tidak akan mengirim lagi, baik karena semua kiriman sudah datang maupun karena sisanya dibatalkan. Akibatnya dijelaskan di [bagian 3.5](doc:#alur-po).</P>
      <FormGuide id="tutup" form={FORMS.tutup} />

      <SubTitle id="form-bast">4.9 Mengunduh BAST</SubTitle>
      <P>BAST adalah berita acara penerimaan BBM, yaitu bukti terima untuk supplier. Satu kedatangan menghasilkan satu BAST dalam bentuk PDF.</P>
      <FormGuide id="bast" form={FORMS.bast} />
      <Callout type="info" title="Nomor BAST mengikuti urutan kedatangan">
        Nomornya gabungan nomor PO dan urutan kedatangan yang sudah terverifikasi, misalnya BAST-1200-270012-01. Verifikasi semua kedatangan sesuai urutan tanggal sebelum mengunduh BAST, supaya nomor yang sudah dibagikan tidak bergeser.
      </Callout>
    </DocSection>
  );
}

export function SecEntry() {
  return (
    <DocSection id="entry" number="5" title="Langkah entry">
      <SubTitle id="entry-petugas">5.1 Petugas penerima</SubTitle>
      <Steps steps={[
        { title: "Ukur tangki sebelum bongkar", body: "Catat tinggi solar dalam cm dan foto tongkat ukurnya. Setelah bongkar dimulai, ukuran ini tidak bisa diulang." },
        { title: "Catat solar yang keluar atau masuk selama bongkar", body: "Misalnya unit yang diisi dari tangki yang sama. Angkanya dipakai di isian Penambahan." },
        { title: "Ukur lagi setelah bongkar selesai", body: "Ukur tangki yang sama, catat tingginya dalam cm, lalu foto tongkat ukurnya." },
        { title: "Isi form Terima Solar", body: "Buka [[Penerimaan]], klik [[+ Terima Solar]], pilih PO, lalu isi data pengiriman dan kedua ukuran tangki." },
        { title: "Periksa kotak Hasil", body: "Bandingkan Total masuk dengan surat jalan. Bila selisihnya besar, periksa dulu tangki yang dipilih dan angka cm-nya." },
        { title: "Lampirkan foto, lalu klik Ajukan Verifikasi", body: "Lampirkan surat jalan dan kedua foto tongkat ukur sebelum mengajukan, karena lampiran terkunci setelahnya." },
      ]} />

      <SubTitle id="entry-verifikator">5.2 Verifikator</SubTitle>
      <Steps steps={[
        { title: "Buka penerimaan yang menunggu", body: "Di daftar, pilih filter status [[Menunggu verifikasi]], lalu klik [[Lihat]]." },
        { title: "Cocokkan dengan lampiran", body: "Periksa PO, plat, tangki, tanggal, liter surat jalan, dan kedua angka cm terhadap fotonya." },
        { title: "Periksa Penambahan dan selisih", body: "Cocokkan Penambahan dengan catatan Solar Keluar. Bila muncul baris **Tambahan diperlukan**, kiriman kurang melebihi toleransi. Bicarakan dengan supplier atau transportir." },
        { title: "Klik Verifikasi atau Tolak", body: "[[Verifikasi]] langsung menambah stok tangki. [[Tolak]] mengembalikan penerimaan ke petugas beserta alasannya." },
      ]} />
    </DocSection>
  );
}
