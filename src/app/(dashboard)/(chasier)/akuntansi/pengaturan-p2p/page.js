import dynamic from 'next/dynamic';

const PengaturanP2pScreen = dynamic(() => import('views/accounting/pengaturan-p2p'), { ssr: false });

export default function Page() {
  return <PengaturanP2pScreen />;
}
