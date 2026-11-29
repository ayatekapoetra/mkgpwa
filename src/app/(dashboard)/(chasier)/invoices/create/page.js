import InvoiceFormPage from "views/cashier/invoices/form-page";

export const metadata = {
  title: "Buat Invoice",
};

export default function Page() {
  return <InvoiceFormPage mode="create" />;
}
