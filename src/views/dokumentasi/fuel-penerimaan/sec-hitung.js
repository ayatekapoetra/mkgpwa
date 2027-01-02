"use client";

import { StockWalk, TankLevels } from "../visuals";
import { Bullets, Calc, Callout, DocSection, DocTable, P, SubTitle } from "../components";

export function SecHitung() {
  return (
    <DocSection id="hitung" number="6" title="Cara liter dihitung">
      <SubTitle id="hitung-sonding">6.1 Dari tinggi solar menjadi liter masuk</SubTitle>
      <P>Sistem mengubah cm menjadi liter memakai tera tangki, yaitu jumlah liter untuk setiap 1 cm, atau memakai tabel kalibrasi bila tangkinya diatur begitu di [Master Fuel](doc:fuel-master). Contoh di bawah memakai tangki TK-01 dengan tera 150 L per cm dan kapasitas 30.000 L.</P>
      <TankLevels title="TK-01 sebelum dan sesudah bongkar"
        desc="Sebelum bongkar tinggi solar 80 cm atau 12.000 liter. Sesudah bongkar tingginya 132,2 cm atau 19.830 liter. Selisihnya 7.830 liter."
        tanks={[
          { label: "Sebelum bongkar", cm: 80, maxCm: 200, liter: 12000, sub: "Sonding awal: 80 × 150" },
          { label: "Sesudah bongkar", cm: 132.2, maxCm: 200, liter: 19830, sub: "Sonding akhir: 132,2 × 150" },
        ]}
        between={["+7.830 L"]} />
      <Calc rows={[
        ["Liter sonding akhir", "19.830 L"],
        ["Liter sonding awal", "− 12.000 L", { minus: true }],
        ["Penambahan (solar terpakai saat bongkar)", "+ 150 L"],
        ["Total masuk", "7.980 L", { bold: true }],
      ]} />

      <SubTitle id="hitung-penambahan">6.2 Kapan Penambahan diisi</SubTitle>
      <P>Dua ukuran tangki hanya benar bila selama bongkar tidak ada solar lain yang keluar atau masuk. Bila ada, sebutkan di Penambahan supaya liter dari truk tetap terhitung utuh.</P>
      <DocTable
        columns={[{ key: "kejadian", label: "Kejadian saat bongkar" }, { key: "isi", label: "Isi Penambahan", width: 190 }, { key: "alasan", label: "Alasannya" }]}
        rows={[
          { kejadian: "Tidak ada solar lain yang keluar atau masuk", isi: "0", alasan: "Selisih dua ukuran sudah sama dengan isi truk yang dibongkar." },
          { kejadian: "Unit diisi 150 L dari tangki yang sama", isi: "150", alasan: "Solar itu datang dari truk, tetapi sudah keluar sebelum tangki diukur lagi." },
          { kejadian: "Solar 200 L dari tangki lain ikut masuk", isi: "-200", alasan: "Solar itu bukan dari truk ini dan sudah dicatat sendiri sebagai Transfer." },
        ]} />
      <P>Solar yang diisikan ke unit tetap dicatat di [Solar Keluar](doc:fuel-solar-keluar). Dengan begitu stok sistem sama dengan hasil ukur terakhir:</P>
      <StockWalk title="Stok TK-01 setelah penerimaan diverifikasi"
        desc="Stok awal 12.000 liter, bertambah 7.980 liter dari penerimaan, berkurang 150 liter karena Solar Keluar saat bongkar. Stok akhir 19.830 liter, sama dengan sonding akhir."
        start={{ label: "Stok awal", value: 12000 }}
        steps={[{ label: "Penerimaan", value: 7980 }, { label: "Solar Keluar saat bongkar", value: -150 }]}
        end={{ label: "Stok akhir" }}
        note="Stok akhir 19.830 L sama dengan liter sonding akhir. Tanpa Penambahan, stok sistem akan kurang 150 L." />

      <SubTitle id="hitung-selisih">6.3 Selisih dengan surat jalan dan toleransi</SubTitle>
      <P>Selisih adalah Total masuk dikurangi Qty surat jalan. Warnanya menunjukkan besarnya selisih, baik kurang maupun lebih:</P>
      <DocTable
        columns={[{ key: "warna", label: "Warna", width: 120 }, { key: "arti", label: "Artinya" }, { key: "contoh", label: "Contoh untuk surat jalan 8.000 L", width: 280 }]}
        rows={[
          { warna: "**Hijau**", arti: "Tepat sama dengan surat jalan.", contoh: "0,00 L (0,00%)" },
          { warna: "**Jingga**", arti: "Ada selisih, tetapi di bawah 1%.", contoh: "−20,00 L (−0,25%)" },
          { warna: "**Merah**", arti: "Selisih 1% atau lebih.", contoh: "−80,00 L (−1,00%)" },
        ]} />
      <P>Toleransi adalah kekurangan yang masih dianggap wajar, dihitung dari persentase Qty surat jalan. Nilai bawaannya 0,3%, dan admin bisa mengubahnya antara 0 dan 5% di [Master Fuel](doc:fuel-master), tab Tangki, kotak Pengaturan Sonding. Persentasenya dikunci pada saat penerimaan diverifikasi.</P>
      <P>Bila kekurangannya melebihi toleransi, rincian penerimaan menampilkan dua baris tambahan. Contoh untuk surat jalan 8.000 L dan total masuk 7.920 L:</P>
      <Calc rows={[
        ["Qty surat jalan", "8.000 L"],
        ["Total masuk", "− 7.920 L", { minus: true }],
        ["Toleransi 0,3% × 8.000 L", "− 24 L", { minus: true }],
        ["Tambahan diperlukan", "56 L", { bold: true }],
      ]} />
      <Callout type="info" title="Selisih besar tidak menghentikan proses">
        Penerimaan tetap bisa diajukan dan diverifikasi walaupun kekurangannya melebihi toleransi. Keputusannya ada pada verifikator.
      </Callout>

      <SubTitle id="hitung-kapasitas">6.4 Batas kapasitas tangki</SubTitle>
      <P>Liter sonding akhir dibandingkan dengan kapasitas tangki. Contoh untuk tangki berkapasitas 30.000 L:</P>
      <DocTable
        columns={[{ key: "liter", label: "Liter sonding akhir", width: 240 }, { key: "akibat", label: "Yang terjadi" }]}
        rows={[
          { liter: "Sampai 30.000 L", akibat: "Diterima tanpa peringatan." },
          { liter: "Di atas 30.000 sampai 30.300 L", akibat: "Muncul peringatan kuning. Penerimaan tetap bisa disimpan." },
          { liter: "Di atas 30.300 L (lebih dari 1%)", akibat: "Tidak bisa disimpan. Total masuk dan Selisih hanya berisi tanda strip, dan pesannya baru muncul setelah Anda klik [[Simpan Draft]] atau [[Ajukan Verifikasi]]." },
        ]} />

      <SubTitle id="hitung-bast">6.5 Jumlah yang dicetak di BAST</SubTitle>
      <P>Contoh memakai surat jalan 8.000 L, total masuk 7.920 L, toleransi 24 L, dan harga total Rp 15.000 per liter di PO.</P>
      <DocTable
        columns={[{ key: "pilihan", label: "Pilihan", width: 220 }, { key: "hitung", label: "Cara menghitung" }, { key: "jumlah", label: "Jumlah", align: "right", mono: true }, { key: "harga", label: "Total harga", align: "right", mono: true }]}
        rows={[
          { pilihan: "**Sesuai aktual + toleransi**", hitung: "Total masuk + toleransi, paling banyak sebesar surat jalan", jumlah: "7.944 L", harga: "Rp 119.160.000" },
          { pilihan: "**Sesuai qty surat jalan**", hitung: "Liter surat jalan apa adanya", jumlah: "8.000 L", harga: "Rp 120.000.000" },
        ]} />
      <P>Pakai pilihan kedua hanya bila jumlah yang disepakati dengan supplier adalah liter surat jalan. Harga diambil dari PO versi yang disetujui. BAST juga memuat rincian harga per liter, hasil ukur tangki, kedatangan ke berapa, liter yang sudah diterima sampai BAST itu, sisa kiriman, serta tempat tanda tangan supplier dan admin.</P>
      <Callout type="info" title="Istilah di PDF sedikit berbeda">
        Di PDF, **Total masuk (aktual)** hanya selisih dua ukuran tangki. Angka yang di layar bernama Total masuk, yaitu setelah Penambahan, di PDF tertulis sebagai **Total diterima**.
      </Callout>

      <SubTitle id="hitung-akuntansi">6.6 Pengaruh ke stok dan akuntansi</SubTitle>
      <Bullets items={[
        "Stok bertambah sebesar Total masuk. Toleransi tidak ikut ditambahkan ke stok.",
        "Stok dicatat pada tanggal terima. Penerimaan tanggal 5 yang baru diverifikasi tanggal 7 tetap menambah stok tanggal 5.",
        "Sejak integrasi akuntansi dinyalakan, setiap verifikasi mengirim jurnal ke mkgkeu. Liter yang ditagihkan supplier di Invoice Masukan jenis Pembelian BBM dihitung dengan cara **Sesuai aktual + toleransi**, apa pun pilihan BAST yang dicetak.",
      ]} />
      <DocTable
        columns={[{ key: "status", label: "Status jurnal", width: 250 }, { key: "arti", label: "Artinya" }]}
        rows={[
          { status: "**Menunggu dikirim ke mkgkeu**", arti: "Jurnal sedang dalam antrean. Tidak perlu tindakan." },
          { status: "**Sudah dijurnal**", arti: "Jurnal sudah tercatat. Nomornya tampil di rincian." },
          { status: "**Gagal di mkgkeu**", arti: "Jurnal belum tercatat. Sampaikan pesan di kotak merah kepada tim akunting. Stok solar tetap benar." },
          { status: "**Jurnal dibalik**", arti: "Verifikasinya dibatalkan, dan jurnalnya sudah dibatalkan juga." },
        ]} />
    </DocSection>
  );
}
