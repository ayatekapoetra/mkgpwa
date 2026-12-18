import dynamic from 'next/dynamic';

const MitraBisnisScreen = dynamic(() => import('views/master/mitra-bisnis'), { ssr: false });

export default function Page() {
  return <MitraBisnisScreen />;
}
