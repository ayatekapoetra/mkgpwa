import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('views/cashier/pelunasan-bbm-afiliasi/detail'), { ssr: false });

export default function Page() {
  return <Screen />;
}
