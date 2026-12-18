import dynamic from 'next/dynamic';

const CreateMitraBisnisScreen = dynamic(() => import('views/master/mitra-bisnis/create'), { ssr: false });

export default function Page() {
  return <CreateMitraBisnisScreen />;
}
