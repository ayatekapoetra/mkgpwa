import AssetPaymentForm from 'views/asset-purchases/payment-form';

// ?purchase=&contract=&installment= — diisi tombol "Bayar angsuran" (halaman kontrak) / "Buat instruksi" (pengajuan).
// &initial=1 — tombol "Pembayaran awal": DP + biaya admin & asuransi + angsuran pertama dalam satu instruksi.
export default function Page({ searchParams }) {
  return <AssetPaymentForm initialPurchaseId={searchParams?.purchase || ''} initialContractId={searchParams?.contract || ''} initialInstallmentId={searchParams?.installment || ''} initialUpfront={searchParams?.initial === '1'} />;
}
