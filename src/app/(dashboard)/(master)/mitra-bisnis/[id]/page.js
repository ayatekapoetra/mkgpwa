import dynamic from 'next/dynamic';

const ShowMitraBisnisScreen = dynamic(() => import('views/master/mitra-bisnis/show'), { ssr: false });

export default function Page() {
  return <ShowMitraBisnisScreen />;
}
