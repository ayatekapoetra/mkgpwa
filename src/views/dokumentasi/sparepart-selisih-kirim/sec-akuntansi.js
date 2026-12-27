"use client";

import { Callout, DocSection, DocTable, Journal, P, SubTitle } from "../components";

export default function SecAkuntansi() {
  return (
    <DocSection id="akuntansi" number="6" title="Perhitungan dan jurnal"
      intro="Nilai yang ditutup selalu DPP (sebelum PPN). PPN tidak ikut, karena PPN baru diakui saat Invoice Masukan pemasok dicatat.">

      <SubTitle id="akuntansi-nilai">6.1 Nilai DPP per item</SubTitle>
      <DocTable
        columns={[
          { key: "mode", label: "Mode", width: 170 },
          { key: "rumus", label: "Nilai yang ditutup" },
        ]}
        rows={[
          { mode: <b>Utang saat DO</b>, rumus: <>Qty tutup × <b>DPP per unit yang tercatat saat DO</b>. Nilai final dihitung ulang saat disetujui dari posisi barang dalam perjalanan item PO itu. Kalau penutupan ini menghabiskan sisa item PO (diterima + ditutup = qty DO), nilainya diambil dari <b>seluruh sisa saldo</b> dalam perjalanan item itu, sehingga selisih pembulatan ikut tertutup.</> },
          { mode: <b>Cara lama</b>, rumus: <>Qty tutup × <b>DPP per unit item PO</b>. DPP per unit = (grand total item PO − PPN item) ÷ qty PO; bila grand total kosong, memakai harga bruto dikurangi potongan.</> },
        ]}
      />
      <P>Nilai di form Buat adalah perkiraan. Nilai yang dijurnal adalah nilai pada dokumen setelah disetujui.</P>

      <SubTitle id="akuntansi-jurnal">6.2 Jurnal per disposisi</SubTitle>
      <P>Satu dokumen menjadi satu jurnal penyesuaian (jenis ADJUSTMENT) di mkgkeu, dengan satu pasang baris per item.</P>
      <Journal title="Klaim ke ekspedisi / Klaim ke pemasok"
        lines={[["11023 Piutang Pihak ke-3", "DPP", "—"], ["    11021 Persediaan Dalam Perjalanan", "—", "DPP"]]} />
      <Journal title="Dibebankan"
        lines={[["71101 Beban Lain-lain", "DPP", "—"], ["    11021 Persediaan Dalam Perjalanan", "—", "DPP"]]} />
      <DocTable dense
        columns={[{ key: "h", label: "Hal", width: 220 }, { key: "ket", label: "Keterangan" }]}
        rows={[
          { h: "Entitas buku besar", ket: "PT MKG → buku MKG; PT MTK dan unit bisnis yang dirutekan ke MTK → buku MTK. PT BTSI dan MGA tidak dijurnal." },
          { h: "Keterangan jurnal", ket: <><i>Tutup selisih kirim SCL-… (KLAIM_EKSPEDISI / KLAIM_PEMASOK / BEBAN): alasan</i>. Memo per baris: <i>Tutup selisih SCL-… · PO item …</i>.</> },
          { h: "Akun lain", ket: <>Akun di atas adalah default. Tim akuntansi dapat menggantinya lewat pemetaan akun mkgkeu <code>P2P_ROLE:SHORTAGE_CLAIM</code> (klaim) dan <code>P2P_ROLE:SHORTAGE_EXPENSE</code> (beban).</> },
          { h: "Buku bantu barang dalam perjalanan", ket: "Untuk item Utang saat DO, saldo dalam perjalanan per item PO di mkgkeu ikut dikurangi. Item cara lama tidak punya buku bantu ini." },
        ]}
      />

      <SubTitle id="akuntansi-tanggal">6.3 Tanggal jurnal</SubTitle>
      <P>
        Tanggal jurnal = <b>Tanggal</b> dokumen (tanggal kejadian). Kalau periode akuntansi pada tanggal itu sudah ditutup atau dikunci
        di mkgkeu, jurnal otomatis dicatat pada <b>tanggal awal periode terbuka berikutnya</b>. Dokumen tetap menyimpan tanggal kejadian aslinya.
      </P>

      <SubTitle id="akuntansi-urutan">6.4 Urutan dengan jurnal DO</SubTitle>
      <P>
        Untuk item Utang saat DO, jurnal tutup selisih mengurangi saldo dalam perjalanan yang dibentuk jurnal DO. Kalau jurnal DO itu
        belum masuk mkgkeu (misalnya masih tertahan karena pemetaan akun), jurnal tutup selisih <b>menunggu</b> sampai jurnal DO masuk,
        dengan pesan <i>"Barang belum tercatat dalam perjalanan (DO belum masuk mkgkeu)"</i>. Selesaikan dulu jurnal DO-nya; jurnal tutup
        selisih diproses ulang setelahnya.
      </P>
      <Callout type="info" title="Rumus kontrol per item PO (PO cara baru)">
        qty diterima + qty ditutup ≤ qty DO, dan saldo dalam perjalanan = DPP DO − DPP diterima − DPP ditutup ≥ 0. Sistem menolak
        penutupan yang melanggar rumus ini.
      </Callout>
    </DocSection>
  );
}
