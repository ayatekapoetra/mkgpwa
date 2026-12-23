import AssetReceiptDetail from 'views/asset-purchases/receipt-detail';

export default function Page({ params }) { return <AssetReceiptDetail purchaseId={params.id} receiptId={params.receiptId} />; }
