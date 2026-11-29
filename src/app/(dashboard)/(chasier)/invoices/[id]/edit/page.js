import InvoiceFormPage from "views/cashier/invoices/form-page";

export const metadata = {
  title: "Ubah Invoice",
};

export default function Page() {
  return <InvoiceFormPage mode="edit" />;
}
