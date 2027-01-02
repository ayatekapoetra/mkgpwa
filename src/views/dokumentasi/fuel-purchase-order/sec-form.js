"use client";

import FormGuide from "../FormGuide";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { FORMS } from "./data";

export function SecForm() {
  return (
    <DocSection id="form" number="4" title="Keterangan layar dan cara mengisi form">
      <SubTitle id="form-daftar">4.1 Daftar PO</SubTitle>
      <P>Daftar menampilkan PO cabang yang sedang Anda buka. Saat pertama dibuka, yang tampil hanya PO bertanggal bulan ini.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 230 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "Empat kartu di atas", arti: "Jumlah PO, liter, nilai rupiah, dan PO yang menunggu persetujuan. Keempatnya dihitung untuk bulan di filter bulan; bila filternya Semua, untuk bulan ini. Draft dan PO yang ditolak tidak ikut dihitung. Filter status dan supplier tidak mengubah angkanya." },
          { bagian: "Cari nomor PO / supplier…", arti: "Ketik sebagian nomor PO atau nama supplier." },
          { bagian: "Filter status, supplier, dan bulan", arti: "Filter bulan berisi 12 bulan terakhir menurut tanggal PO. Pilih [[Bulan: Semua]] untuk mencari PO yang lebih lama atau yang tanggalnya bulan depan." },
          { bagian: "Nomor PO", arti: "Tertulis **(belum bernomor)** selama PO belum pernah diajukan." },
          { bagian: "Harga/L", arti: "Harga per liter yang sudah memuat pajak dan ongkos angkut." },
          { bagian: "Status", arti: "Sama dengan diagram di bagian 3.2. Revisi yang belum diputuskan tertulis Revisi 1 · menunggu." },
          { bagian: "Aksi", arti: "[[Lihat]] membuka rincian PO. [[PDF]] tampil bila PO sudah pernah disetujui." },
        ]} />

      <SubTitle id="form-buat">4.2 Membuat PO</SubTitle>
      <FormGuide id="buat" form={FORMS.buat} />
      <P>Panel **Rincian harga per liter** di samping form menghitung sendiri setelah supplier, qty, dan harga dasar terisi. Arti tiap barisnya ada di bagian 6. Cocokkan totalnya dengan surat harga supplier sebelum mengajukan.</P>
      <DocTable maxWidth={760}
        columns={[{ key: "tombol", label: "Tombol", width: 150 }, { key: "hasil", label: "Yang terjadi" }]}
        rows={[
          { tombol: "[[Simpan Draft]]", hasil: "PO tersimpan tanpa nomor dan masih bisa diubah. Semua isian wajib tetap harus terisi." },
          { tombol: "[[Ajukan]]", hasil: "PO disimpan, mendapat nomor, lalu menunggu persetujuan. Isi dan lampirannya terkunci." },
          { tombol: "[[Batal]]", hasil: "Keluar dari form tanpa menyimpan. Isian yang diketik hilang." },
        ]} />

      <SubTitle id="form-timpa">4.3 Kapan harga boleh ditimpa</SubTitle>
      <P>Harga dasar dan OAT diambil dari tab Harga Periode di [Master](doc:fuel-master), sesuai supplier dan tanggal PO. Keduanya boleh diganti dan PO tetap bisa diajukan.</P>
      <Bullets items={[
        "**Harga berubah untuk semua pesanan:** minta admin memperbarui Harga Periode di Master, lalu pilih ulang suppliernya di form.",
        "**Harga khusus untuk satu pesanan:** ketik harganya di PO dan lampirkan surat harga supplier.",
      ]} />
      <Callout type="warning" title="Ketikan Anda bisa tertimpa">
        Setiap kali supplier atau tanggal PO diganti, harga dasar dan OAT diisi ulang dari harga periode. Sebaliknya, bila supplier yang baru dipilih belum punya harga periode, angka supplier sebelumnya masih tertinggal di form. Periksa lagi kedua angka itu sebelum menyimpan.
      </Callout>

      <SubTitle id="form-edit">4.4 Mengubah draft atau PO yang ditolak</SubTitle>
      <P>Buka PO-nya, lalu klik [[Edit]]. Isiannya sama dengan form buat. Ada dua perbedaan:</P>
      <Bullets items={[
        "**Lampiran langsung tersimpan.** Berkas yang dipilih atau dihapus berlaku saat itu juga, walaupun Anda kemudian klik [[Batal]].",
        "**Tarif pajak tidak ikut berubah.** PO memakai tarif supplier saat pertama disimpan. Bila tarif di Master berubah sesudahnya, panel rincian di form bisa berbeda dengan hasil simpan. Angka yang benar adalah yang tampil di rincian PO setelah disimpan.",
      ]} />

      <SubTitle id="form-revisi">4.5 Mengajukan revisi</SubTitle>
      <FormGuide id="revisi" form={FORMS.revisi} />
      <P>Lampiran yang ditambah atau dihapus di form revisi baru berlaku setelah [[Ajukan Revisi]] diklik. Tarif pajaknya tetap tarif saat PO pertama disimpan.</P>

      <SubTitle id="form-lampiran">4.6 Aturan lampiran</SubTitle>
      <DocTable maxWidth={760}
        columns={[{ key: "aturan", label: "Aturan", width: 190 }, { key: "isi", label: "Keterangan" }]}
        rows={[
          { aturan: "Jenis berkas", isi: "JPG, JPEG, PNG, dan PDF. Foto HEIC dari iPhone harus diubah dulu ke JPG." },
          { aturan: "Ukuran dan jumlah", isi: "Paling besar 10 MB per berkas, paling banyak 10 berkas per PO." },
          { aturan: "Berkas berwarna merah", isi: "Berkas yang jenis atau ukurannya salah tidak ikut tersimpan, walaupun PO berhasil disimpan. Berkas yang gagal terkirim bisa diulang dengan [[Coba lagi]]." },
          { aturan: "Setelah diajukan", isi: "Lampiran tidak bisa ditambah atau dihapus. Gunakan [[Revisi]] setelah PO disetujui." },
          { aturan: "Lampiran yang dihapus", isi: "Namanya tetap tercatat di Riwayat lampiran pada rincian PO." },
        ]} />

      <SubTitle id="form-rincian">4.7 Rincian PO</SubTitle>
      <P>Klik [[Lihat]] di daftar untuk membukanya. Tombol yang tampil mengikuti status PO dan hak akses Anda.</P>
      <DocTable
        columns={[{ key: "bagian", label: "Bagian layar", width: 230 }, { key: "arti", label: "Gunanya" }]}
        rows={[
          { bagian: "Lampiran", arti: "[[Lihat]] membuka berkas di tab baru, [[Unduh]] menyimpannya. Penyetuju membaca surat harga di sini sebelum memutuskan." },
          { bagian: "[[Edit]] atau [[Revisi]]", arti: "Edit untuk draft dan PO yang ditolak, Revisi untuk PO yang disetujui." },
          { bagian: "[[Ajukan]]", arti: "Mengajukan draft atau PO yang sudah diperbaiki tanpa membuka form." },
          { bagian: "[[Setujui]] dan [[Tolak]]", arti: "Untuk penyetuju. Setujui meminta konfirmasi berisi nomor dan total PO, lalu [[Ya, setujui]]." },
          { bagian: "Kartu Penerimaan", arti: "Qty PO, liter yang sudah diterima, yang menunggu verifikasi, sisanya, dan daftar kedatangan. Tampil setelah PO disetujui, untuk pengguna yang boleh melihat menu Penerimaan." },
          { bagian: "Data PO", arti: "Saat revisi menunggu, nilai yang berubah berwarna kuning dengan tulisan **(sebelumnya …)**. Ini berlaku untuk qty, tanggal kirim, harga dasar, OAT, harga per liter, dan total. Perubahan supplier, tanggal PO, alamat, nama barang, dan catatan tidak ditandai." },
          { bagian: "Riwayat", arti: "Siapa melakukan apa dan kapan, termasuk alasan revisi dan alasan penolakan." },
          { bagian: "[[Unduh PDF (Rev. 0)]]", arti: "Di bawah Riwayat. Angka Rev. menunjukkan versi yang akan diunduh." },
        ]} />

      <SubTitle id="form-tolak">4.8 Menolak PO atau revisi</SubTitle>
      <FormGuide id="tolak" form={FORMS.tolak} />
      <P>PO pertama yang ditolak menjadi berstatus Ditolak dan harus diperbaiki. Revisi yang ditolak kembali ke versi yang terakhir disetujui, seperti di bagian 3.4.</P>

      <SubTitle id="form-tutup">4.9 Menutup PO</SubTitle>
      <FormGuide id="tutup" form={FORMS.tutup} />

      <SubTitle id="form-pdf">4.10 Mencetak PO</SubTitle>
      <P>PDF diunduh dari tombol [[PDF]] di daftar atau tombol [[Unduh PDF]] di rincian PO. Isinya selalu versi yang terakhir disetujui.</P>
      <Bullets items={[
        "Yang tercetak: nomor PO, supplier, nama barang, liter, harga, rincian pajak, tanggal kirim, alamat, periode harga, TOP, dan catatan.",
        "Kolom tanda tangan berisi nama penyetuju (Diketahui Oleh) dan nama pembuat (Dibuat Oleh), beserta waktu persetujuannya.",
        "Setiap unduhan tercatat di Riwayat.",
      ]} />
    </DocSection>
  );
}
