'use client';

import { useParams } from 'next/navigation';
import AkunKasBankForm from './form';

export default function EditAkunKasBankScreen({ type = 'bank' }) {
  const { id } = useParams();
  return <AkunKasBankForm type={type} id={id} />;
}
