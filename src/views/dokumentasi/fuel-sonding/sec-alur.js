"use client";

import Diagram from "../Diagram";
import { OperationalDay } from "../visuals";
import { Bullets, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";
import { DIAGRAMS } from "./data";

export function SecAlur() {
  return (
    <DocSection id="alur" number="3" title="Alur dan status">
      <SubTitle id="alur-harian">3.1 Dari mengukur sampai kunci terbuka</SubTitle>
      <Diagram data={DIAGRAMS.alur} />

      <SubTitle id="alur-waktu">3.2 Kapan sonding satu hari bisa diisi</SubTitle>
      <P>
        Satu hari operasional berjalan dari pukul 07.00 sampai 06.59 keesokan harinya, waktu WITA. Sondingnya baru bisa diisi mulai pukul 06.00 keesokan harinya.
        Jadi sonding 5 Februari diukur dan diisi pada pagi tanggal 6 Februari.
      </P>
      <OperationalDay title="Sonding untuk hari operasional 5 Februari"
        desc="Hari operasional 5 Februari berjalan dari pukul 07.00 tanggal 5 sampai 06.59 tanggal 6. Solar Keluar pukul 17.00 dan pukul 05.00 dini hari sama-sama masuk hari itu. Sonding 5 Februari bisa diisi mulai pukul 06.00 tanggal 6."
        day="5 Februari" next="6 Februari"
        events={[
          { hour: 17, label: "Solar Keluar 17.00", sub: "masuk hari operasional\n5 Februari" },
          { hour: 29, label: "Solar Keluar 05.00", sub: "tetap masuk\n5 Februari", align: "end" },
          { hour: 30, label: "Sonding Tutup", sub: "untuk 5 Februari,\nmulai pukul 06.00", tone: "warning", align: "start" },
        ]} />
      <DocTable
        columns={[{ key: "ukur", label: "Anda mengukur" }, { key: "pilih", label: "Pilih Hari operasional ditutup" }]}
        rows={[
          { ukur: "6 Februari pukul 06.15", pilih: "**5 Februari.** Sebelum pukul 07.00 layar masih menampilkan 4 Februari atau hari sebelumnya, jadi klik [[›]] sampai tanggal 5." },
          { ukur: "6 Februari pukul 07.30", pilih: "**5 Februari.** Tanggal ini terisi sendiri bila sonding 5 Februari belum lengkap." },
          { ukur: "Melengkapi sonding yang terlewat", pilih: "Tanggal yang terlewat. Hari yang lama tetap bisa diisi." },
        ]} />
      <Callout type="tip" title="Waktu mengukur yang paling tepat">
        Ukur setelah pengisian terakhir malam itu dan sebelum pengisian pertama pagi itu. Solar yang keluar di antaranya akan terlihat sebagai selisih.
      </Callout>

      <SubTitle id="alur-status">3.3 Arti status</SubTitle>
      <DocTable
        columns={[{ key: "status", label: "Status", width: 190 }, { key: "arti", label: "Artinya" }, { key: "tindakan", label: "Yang dilakukan" }]}
        rows={[
          { status: "**OK** (hijau)", arti: "Selisihnya tidak melewati toleransi.", tindakan: "Tidak ada." },
          { status: "**SELISIH** (merah)", arti: "Selisihnya melewati toleransi, lebih atau kurang.", tindakan: "Telusuri penyebabnya, lihat bagian 6.4." },
          { status: "**BELUM SONDING** (kuning)", arti: "Hari itu wajib disonding dan sudah bisa diisi, tetapi hasil ukurnya belum ada.", tindakan: "Isi sondingnya." },
          { status: "**Belum wajib** (abu-abu)", arti: "Hasil ukur belum ada, dan hari itu belum wajib atau belum waktunya diisi.", tindakan: "Boleh tetap diisi bila harinya sudah selesai." },
          { status: "**Belum aktif** (abu-abu)", arti: "Tangki belum punya saldo awal pada hari itu.", tindakan: "Isi saldo awal di [Stok Solar](doc:fuel-stok)." },
        ]} />

      <SubTitle id="alur-kunci">3.4 Kunci transaksi hari berikutnya</SubTitle>
      <P>
        Setelah kewajiban sonding diaktifkan, Solar Keluar dan Transfer tanggal 6 Februari ditolak selama sonding 5 Februari untuk tangki itu belum ada.
        Form transaksinya menampilkan kotak merah dengan tombol <Ui>Isi sonding … →</Ui> yang langsung membuka form sonding untuk tangki dan tanggal yang tepat.
      </P>
      <Bullets items={[
        "Kunci berlaku per tangki. Tangki lain yang sudah disonding tetap bisa dipakai.",
        "Yang diperiksa hanya ada atau tidaknya sonding. Status SELISIH tetap membuka kunci.",
        "Transfer membutuhkan sonding tangki asal **dan** tangki tujuan. Bila tangki tujuan milik cabang lain, petugas cabang itu yang mengisinya.",
        "Penerimaan tidak ikut terkunci.",
      ]} />
      <Callout type="info" title="Kunci tidak berlaku bila">
        Tanggal wajib sonding di Master belum diisi, hari sebelumnya lebih awal dari tanggal wajib itu, atau hari sebelumnya lebih awal dari saldo awal tangki.
      </Callout>

      <SubTitle id="alur-ubah">3.5 Kapan sonding masih bisa diubah</SubTitle>
      <P>Sonding bisa diubah dengan alasan, dan tidak bisa dihapus. Setelah salah satu keadaan di bawah terjadi, angkanya terkunci.</P>
      <DocTable
        columns={[{ key: "sebab", label: "Terkunci karena" }, { key: "buka", label: "Cara membukanya" }]}
        rows={[
          { sebab: "Tangki itu sudah punya Solar Keluar, Transfer, atau Penerimaan terverifikasi pada hari operasional berikutnya.", buka: "Nomor transaksinya tertulis di [[Rincian]]. Minta admin menghapus Solar Keluar atau Transfer itu dengan alasan, perbaiki sondingnya, lalu catat ulang transaksinya. Kunci karena Penerimaan tidak bisa dibuka dari layar ini." },
          { sebab: "Tangki itu sudah diopname pada hari yang sama atau sesudahnya, dan opnamenya disetujui.", buka: "Batalkan opnamenya dulu di [Opname Solar](doc:fuel-opname)." },
          { sebab: "Bulannya sudah ditutup.", buka: "Minta bulan itu dibuka kembali di [Tutup Bulan Solar](doc:fuel-tutup-bulan)." },
        ]} />
      <Callout type="warning" title="Periksa angkanya sebelum pengisian pertama">
        Begitu satu Solar Keluar hari ini tersimpan, sonding kemarin untuk tangki itu langsung terkunci.
      </Callout>
    </DocSection>
  );
}
