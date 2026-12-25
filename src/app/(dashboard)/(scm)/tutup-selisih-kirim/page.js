import dynamic from 'next/dynamic';

const TutupSelisihKirimScreen = dynamic(() => import('views/scm/tutup-selisih-kirim'), { ssr: false });

export default function Page() {
  return <TutupSelisihKirimScreen />;
}
