import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('views/cashier/pelunasan-bbm-afiliasi/form'), { ssr: false });

export default function Page() {
  return <Screen />;
}
