import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('views/cashier/pelunasan-bbm-afiliasi'), { ssr: false });

export default function Page() {
  return <Screen />;
}
