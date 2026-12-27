import dynamic from 'next/dynamic';

const DokumentasiTutupSelisihKirim = dynamic(() => import('views/dokumentasi/sparepart-selisih-kirim'), { ssr: false });

export default function Page() {
  return <DokumentasiTutupSelisihKirim />;
}
