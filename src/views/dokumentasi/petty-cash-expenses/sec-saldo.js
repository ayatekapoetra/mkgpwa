"use client";

import { Bullets, Calc, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";

export default function SecSaldo() {
  return (
    <DocSection id="saldo" number="6" title="Saldo kas kecil"
      intro="Mulai 28 Desember 2026, pengeluaran yang totalnya melebihi saldo kas kecil tidak bisa diajukan. Bagian ini menjelaskan dari mana saldo itu berasal dan apa yang harus dilakukan bila saldo kurang.">

      <SubTitle id="saldo-sumber">6.1 Sumber saldo</SubTitle>
      <P>
        Saldo kas kecil dibaca dari <b>mkgkeu</b> (buku besar), bukan dari catatan kas mkgapp. Yang dipakai adalah <b>saldo tersedia</b>:
      </P>
      <Calc rows={[
        ["Saldo buku (jurnal Posted, termasuk saldo awal)", "A"],
        ["+ uang masuk yang jurnalnya Disetujui tetapi belum di-post (misalnya Transfer Bank-Kas)", "B"],
        ["− uang keluar yang jurnalnya Disetujui tetapi belum di-post (misalnya Petty Cash sebelumnya)", "C", { minus: true }],
        ["− Petty Cash kas ini yang sudah Diajukan tetapi belum diterima mkgkeu", "D", { minus: true }],
        ["Saldo tersedia", "A + B − C − D", { bold: true }],
      ]} />
      <P>
        Komponen D menutup jeda beberapa detik antara Ajukan dan jurnal masuk ke mkgkeu, supaya dua pengajuan berturut-turut tidak
        sama-sama lolos dengan saldo yang sama.
      </P>

      <SubTitle id="saldo-aturan">6.2 Aturan pemeriksaan</SubTitle>
      <DocTable
        columns={[{ key: "kondisi", label: "Kondisi", width: 300 }, { key: "hasil", label: "Hasil" }]}
        rows={[
          { kondisi: <b>Total ≤ saldo tersedia</b>, hasil: "Boleh diajukan." },
          { kondisi: <b>Total &gt; saldo tersedia</b>, hasil: <>Draf <b>boleh disimpan</b>, tetapi <b>Ajukan ditolak</b>. Pesan menyebut total, saldo tersedia, dan kekurangannya dalam Rupiah.</> },
          { kondisi: <><b>Saldo tidak terbaca</b> (mkgkeu tidak merespons, atau kas belum aktif di mkgkeu)</>, hasil: "Boleh diajukan, dengan peringatan kuning bahwa saldo tidak diperiksa. Fitur tidak berhenti hanya karena mkgkeu sedang bermasalah." },
          { kondisi: <><b>Kas belum dipetakan</b> di mkgkeu</>, hasil: "Tidak bisa diajukan, apa pun saldonya. Akuntan harus memetakannya dulu." },
        ]}
      />
      <Callout type="info" title="Angka di layar bisa terlambat hingga 1 menit">
        Saldo di form dan detail disimpan sementara (±60 detik) supaya halaman cepat. Saat <Ui>Ajukan</Ui>, saldo selalu dibaca ulang
        langsung dari mkgkeu, dan hasil itulah yang menentukan. Jadi kalau kas baru saja diisi, pengajuan bisa saja berhasil walaupun
        layar masih menunjukkan kotak merah. Muat ulang halaman untuk melihat angka terbaru.
      </Callout>

      <SubTitle id="saldo-kurang">6.3 Bila saldo kurang</SubTitle>
      <Bullets ordered items={[
        <>Simpan pengeluaran sebagai draf dan lampirkan notanya, supaya tidak lupa.</>,
        <>Ajukan pengisian kas kecil lewat <Ui>Chasier › Transfer Bank-Kas</Ui>, minimal sebesar kekurangan yang disebut di pesan (sebaiknya sesuai kebutuhan kas beberapa hari ke depan).</>,
        <>Tunggu sampai jurnal transfer tercatat di mkgkeu. Transfer langsung dihitung begitu jurnalnya Disetujui. Transfer lewat <b>dana dalam perjalanan</b> baru masuk ke kas setelah penerimaannya dikonfirmasi.</>,
        <>Buka lagi draf Petty Cash, muat ulang halaman, lalu <Ui>Ajukan</Ui>.</>,
      ]} />
      <Callout type="warning" title="Saldo selalu kurang padahal uang fisik ada?">
        Artinya catatan saldo di mkgkeu belum lengkap: saldo awal kas kecil belum diinput, pengisian kas dulu tidak lewat Transfer Bank-Kas,
        atau jurnal pengisian ditolak. Jangan memecah nota supaya lolos. Hubungi akuntan untuk melengkapi saldo kas kecil di mkgkeu.
      </Callout>
    </DocSection>
  );
}
