"use client";

import { Bullets, Callout, DocSection, DocTable, P, SubTitle, Ui } from "../components";

export default function SecRingkasan() {
  return (
    <>
      <DocSection id="ringkasan" number="1" title="Apa itu Tutup Selisih Kirim"
        intro="Tutup Selisih Kirim adalah dokumen untuk menyatakan bahwa sebagian barang pembelian tidak akan pernah sampai di gudang: tidak jadi dikirim pemasok, hilang, atau rusak di perjalanan. Dokumen ini menutup sisa itu supaya tidak terbuka selamanya, dan mencatat ke mana kerugiannya dibebankan.">
        <P>
          Menu ada di <Ui>Warehouse › Tutup Selisih Kirim</Ui> (alamat <code>/tutup-selisih-kirim</code>). Setiap dokumen harus
          dilampiri berita acara dan disetujui orang kedua dari keuangan/akunting sebelum berlaku. Setelah disetujui,
          aplikasi akuntansi (mkgkeu) membuat jurnalnya.
        </P>

        <SubTitle id="ringkasan-kenapa">1.1 Kenapa perlu ditutup</SubTitle>
        <P>
          Mulai PO yang di-close 1 Januari 2027 (PT MKG dan MTK), utang pembelian diakui saat pemasok menyerahkan barang lewat
          Delivery Order (DO). Saat itu nilai barang dicatat di akun <b>11021 Persediaan Dalam Perjalanan</b>. Saldo itu baru
          berkurang ketika gudang menerima barang. Kalau sebagian barang tidak pernah sampai, tanpa dokumen ini:
        </P>
        <Bullets items={[
          <>saldo <b>Persediaan Dalam Perjalanan</b> tetap menggantung dan laporan keuangan tidak menunjukkan kerugian yang sebenarnya;</>,
          <>sisa DO atau surat jalan tetap terlihat terbuka, sehingga surat jalan tidak pernah selesai (status <b>receiving</b>);</>,
          <>tidak ada catatan siapa yang menanggung kerugian: ekspedisi, pemasok, atau perusahaan.</>,
        ]} />

        <SubTitle id="ringkasan-tahap">1.2 Dua jenis selisih (Tahap)</SubTitle>
        <DocTable
          columns={[
            { key: "tahap", label: "Tahap", width: 230 },
            { key: "kapan", label: "Dipakai bila" },
            { key: "qty", label: "Sisa yang bisa ditutup", width: 260 },
          ]}
          rows={[
            { tahap: <b>DO belum dikirim (sisa di pemasok)</b>, kapan: "Qty di DO belum seluruhnya dimuat ke surat jalan, dan sisanya dipastikan tidak akan dikirim. Contoh: pemasok kehabisan stok setelah DO dibuat.", qty: "Qty DO − qty yang sudah dimuat ke surat jalan" },
            { tahap: <b>Surat jalan belum diterima (hilang di jalan)</b>, kapan: "Barang sudah berangkat dengan surat jalan, tetapi qty yang diterima gudang lebih sedikit. Contoh: 2 dari 10 ban hilang atau rusak berat di jalan.", qty: "Qty surat jalan − qty yang sudah diterima gudang" },
          ]}
        />
        <P>
          Dari sisa itu masih dikurangi qty yang sedang ada di dokumen Tutup Selisih Kirim lain yang berstatus Draft, Diajukan,
          atau Disetujui. Jadi satu sisa tidak bisa ditutup dua kali.
        </P>

        <SubTitle id="ringkasan-disposisi">1.3 Disposisi: siapa menanggung kerugian</SubTitle>
        <DocTable
          columns={[
            { key: "d", label: "Disposisi", width: 230 },
            { key: "arti", label: "Artinya" },
            { key: "akun", label: "Akun debit (default)", width: 220 },
          ]}
          rows={[
            { d: <b>Klaim ke ekspedisi</b>, arti: "Barang hilang/rusak di tangan ekspedisi. Perusahaan akan menagih ganti rugi ke ekspedisi.", akun: "11023 Piutang Pihak ke-3" },
            { d: <b>Klaim ke pemasok</b>, arti: "Kekurangan menjadi tanggungan pemasok: pemasok akan mengganti barang, memotong tagihan, atau mengembalikan uang.", akun: "11023 Piutang Pihak ke-3" },
            { d: <b>Dibebankan (beban selisih)</b>, arti: "Tidak ada pihak yang bisa ditagih. Kerugian ditanggung perusahaan.", akun: "71101 Beban Lain-lain" },
          ]}
        />
        <Callout type="warning" title="Bukan untuk retur atau koreksi qty">
          Tutup Selisih Kirim tidak mengubah qty di DO maupun surat jalan. Dokumen fisik tetap apa adanya. Kalau DO atau surat jalan
          salah ketik, perbaiki atau batalkan dokumennya di menu masing-masing. Kalau barang sudah diterima lalu dikembalikan
          ke pemasok, itu retur, bukan tutup selisih.
        </Callout>

        <SubTitle id="ringkasan-mode">1.4 PO cara lama dan PO cara baru</SubTitle>
        <P>
          Kolom <Ui>Mode</Ui> di layar menunjukkan cara pengakuan utang PO asal barang:
        </P>
        <DocTable
          columns={[
            { key: "mode", label: "Mode", width: 170 },
            { key: "arti", label: "Arti" },
            { key: "efek", label: "Saat tutup selisih disetujui" },
          ]}
          rows={[
            { mode: <b>Utang saat DO</b>, arti: "PO cara baru: utang diakui saat DO (PO MKG/MTK yang di-close mulai 1 Januari 2027).", efek: "Posisi barang dalam perjalanan per item PO dikurangi, lalu dijurnal di mkgkeu. Nilai memakai harga DPP per unit yang tercatat saat DO." },
            { mode: <b>Cara lama</b>, arti: "PO cara lama: utang dijurnal saat PO di-close.", efek: "Tetap dijurnal di mkgkeu dengan nilai DPP dari item PO, tetapi tanpa catatan posisi per item PO." },
          ]}
        />
      </DocSection>

      <DocSection id="peran" number="2" title="Siapa melakukan apa"
        intro="Tutup Selisih Kirim memakai prinsip maker-checker: yang membuat dan yang menyetujui harus orang berbeda.">
        <DocTable
          columns={[
            { key: "peran", label: "Peran", width: 200 },
            { key: "siapa", label: "Siapa", width: 280 },
            { key: "tugas", label: "Yang dilakukan" },
          ]}
          rows={[
            { peran: <b>Pembuat</b>, siapa: "Staf gudang/logistik dengan hak menu Tutup Selisih Kirim (lihat + tambah/ubah).", tugas: "Membuat draft, mengunggah berita acara, mengajukan, dan membatalkan draft/pengajuan bila tidak jadi." },
            { peran: <b>Penyetuju</b>, siapa: <>User ber-usertype <b>developer, administrator, keuangan, finance, atau akunting</b>. Usertype admin-keuangan dan Admin-Finance tidak termasuk.</>, tugas: "Memeriksa dokumen dan berita acara, lalu Setujui atau Tolak. Tidak boleh menyetujui dokumen yang ia buat atau ajukan sendiri." },
            { peran: <b>Akuntan</b>, siapa: "Pengguna mkgkeu.", tugas: "Memeriksa dan mem-post jurnal yang dibuat mkgkeu, lalu menindaklanjuti klaim (piutang 11023) sampai lunas." },
          ]}
        />
        <Callout type="info" title="Hak akses saat fitur pertama kali aktif">
          Saat fitur diaktifkan, pengguna yang punya akses <Ui>Penerimaan Barang</Ui> otomatis mendapat hak lihat + buat di menu ini, dan
          pengguna aktif ber-usertype penyetuju mendapat hak lihat. Penyetuju tetap bisa membuka halaman lewat alamat <code>/tutup-selisih-kirim</code> walaupun menunya tidak tampil.
          Hak menyetujui ditentukan oleh usertype, bukan oleh kolom Approve di pengaturan hak akses.
        </Callout>
      </DocSection>
    </>
  );
}
