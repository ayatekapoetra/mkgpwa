import AssetPaymentForm from 'views/asset-purchases/payment-form';

// ?purchase=&contract=&installment= — diisi tombol "Bayar angsuran" (halaman kontrak) / "Buat instruksi" (pengajuan).
export default function Page({ searchParams }) {
  return <AssetPaymentForm initialPurchaseId={searchParams?.purchase || ''} initialContractId={searchParams?.contract || ''} initialInstallmentId={searchParams?.installment || ''} />;
}
