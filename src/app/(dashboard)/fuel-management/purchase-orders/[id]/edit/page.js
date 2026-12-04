'use client';

import { useParams } from 'next/navigation';

// PROJECT IMPORTS
import PurchaseOrderForm from 'views/fuel-management/purchase-orders/form';

const FuelPurchaseOrderEditPage = () => {
  const { id } = useParams();
  return <PurchaseOrderForm key={id} id={id} />;
};

export default FuelPurchaseOrderEditPage;
