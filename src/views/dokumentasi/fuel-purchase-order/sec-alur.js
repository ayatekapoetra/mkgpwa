"use client";

import Diagram from "../Diagram";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan status">
      <SubTitle id="alur-orang">3.1 Dari membuat PO sampai siap diterima</SubTitle>
      <Diagram data={DIAGRAMS.alur} />

      <SubTitle id="alur-status">3.2 Status PO</SubTitle>
      <Diagram data={DIAGRAMS.status} />
      <DocTable
        columns={[{ key: "status", label: "Status", width: 190 }, { key: "ubah", label: "Mengubah isi dan lampiran" }, { key: "pdf", label: "PDF" }, { key: "terima", label: "Penerimaan solar" }]}
        rows={[
          { status: "**Draft**", ubah: "Bisa, lewat [[Edit]].", pdf: "Belum ada", terima: "Belum bisa" },
          { status: "**Menunggu persetujuan**", ubah: "Tidak bisa. Bila ada yang salah, minta penyetuju menolaknya.", pdf: "Belum ada", terima: "Belum bisa" },
          { status: "**Ditolak**", ubah: "Bisa, lewat [[Edit]]. Setelah itu ajukan lagi; nomornya tetap.", pdf: "Belum ada", terima: "Belum bisa" },
          { status: "**Disetujui**", ubah: "Hanya lewat [[Revisi]].", pdf: "Bisa diunduh", terima: "Bisa" },
          { status: "**Revisi … menunggu**", ubah: "Tidak bisa, sampai revisi diputuskan.", pdf: "Versi terakhir yang disetujui", terima: "Tidak bisa membuat atau mengajukan penerimaan baru" },
        ]} />
      <P>PO tidak bisa dihapus, apa pun statusnya. Draft yang salah bisa diubah isinya untuk pesanan berikutnya, asal cabangnya sama.</P>

      <SubTitle id="alur-nomor">3.3 Nomor PO</SubTitle>
      <P>Nomor keluar saat PO pertama kali diajukan dan tidak berubah lagi, walaupun PO ditolak, diajukan ulang, atau direvisi. Contoh **1200-270012**:</P>
      <DocTable maxWidth={760} stack={false} dense
        columns={[{ key: "bagian", label: "Bagian", width: 110, mono: true }, { key: "arti", label: "Artinya" }]}
        rows={[
          { bagian: "1200", arti: "Awalan cabang, diatur di tab Cabang pada [Master](doc:fuel-master). PO memakai cabang yang sedang dibuka saat PO dibuat." },
          { bagian: "27", arti: "Dua angka tahun dari tanggal PO." },
          { bagian: "0012", arti: "Urutan pengajuan dalam tahun itu, dihitung sendiri untuk tiap awalan." },
        ]} />

      <SubTitle id="alur-revisi">3.4 Mengubah PO yang sudah disetujui</SubTitle>
      <P>Isi PO yang disetujui tidak bisa langsung diubah. Anda mengajukan revisi, dan versi lama tetap berlaku sampai revisi itu disetujui.</P>
      <DocTable
        columns={[{ key: "hal", label: "Yang dibandingkan", width: 190 }, { key: "tunggu", label: "Selama revisi menunggu" }, { key: "ya", label: "Revisi disetujui" }, { key: "tidak", label: "Revisi ditolak" }]}
        rows={[
          { hal: "**Status**", tunggu: "Revisi 1 · Menunggu persetujuan", ya: "Disetujui · Rev. 1", tidak: "Kembali ke Disetujui, versi sebelumnya" },
          { hal: "**Isi PO**", tunggu: "Isi baru tampil di layar beserta nilai sebelumnya", ya: "Memakai isi baru", tidak: "Semua isi kembali ke versi yang terakhir disetujui" },
          { hal: "**Lampiran**", tunggu: "Lampiran yang ditambah dan dihapus sudah terlihat", ya: "Mengikuti revisi", tidak: "Lampiran tambahan dibuang, yang dihapus dikembalikan" },
          { hal: "**PDF**", tunggu: "Masih versi lama", ya: "Versi baru, bertanda (Rev. 1)", tidak: "Versi lama" },
          { hal: "**Penerimaan**", tunggu: "PO hilang sementara dari pilihan di form Penerimaan", ya: "Bisa dipakai lagi", tidak: "Bisa dipakai lagi" },
        ]} />
      <Callout type="warning" title="Jangan mengajukan revisi saat mobil tangki sedang dalam perjalanan">
        Petugas tidak bisa membuat atau mengajukan penerimaan untuk PO itu sampai revisinya diputuskan. Penerimaan yang sudah menunggu verifikasi tetap bisa diverifikasi.
      </Callout>
      <Bullets items={[
        "Nomor revisi yang ditolak tidak dipakai lagi. Bila Rev. 1 ditolak, revisi berikutnya menjadi Rev. 2.",
        "Sejak integrasi akuntansi dinyalakan, nilai penerimaan dihitung dari versi PO yang berlaku saat penerimaan itu diverifikasi. Revisi harga sesudahnya tidak mengubah penerimaan yang sudah diverifikasi.",
      ]} />

      <SubTitle id="alur-terima">3.5 Status terima dan Tutup PO</SubTitle>
      <P>Setelah disetujui, rincian PO menampilkan kartu Penerimaan. Status di kartu itu terpisah dari status persetujuan dan hanya menghitung penerimaan yang sudah diverifikasi.</P>
      <DocTable maxWidth={760}
        columns={[{ key: "status", label: "Status terima", width: 170 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { status: "**Belum diterima**", arti: "Belum ada penerimaan yang diverifikasi." },
          { status: "**Diterima sebagian**", arti: "Total yang diverifikasi masih kurang dari Qty PO." },
          { status: "**Diterima penuh**", arti: "Total yang diverifikasi sama dengan atau lebih dari Qty PO. PO tetap bisa dipakai menerima solar sampai ditutup." },
          { status: "**Ditutup**", arti: "PO ditutup dengan tombol [[Tutup PO (alasan)]] dan tidak bisa menerima solar lagi." },
        ]} />
      <P>Tutup PO dipakai bila sisa pesanan tidak akan dikirim. Penutupan tidak bisa dibatalkan, jadi selesaikan dulu semua penerimaan yang masih menunggu verifikasi.</P>
    </DocSection>
  );
}
