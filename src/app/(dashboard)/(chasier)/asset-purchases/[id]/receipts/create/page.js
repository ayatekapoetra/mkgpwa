import AssetReceiptForm from 'views/asset-purchases/receipt-form';

export default function Page({ params }) { return <AssetReceiptForm purchaseId={params.id} />; }
