import dynamic from 'next/dynamic';

const Screen = dynamic(() => import('views/cashier/petty-cash-expenses/detail'), { ssr: false });

export default function Page() {
  return <Screen />;
}
