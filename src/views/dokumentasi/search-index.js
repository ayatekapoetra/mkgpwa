import { DOCS } from "./registry";
import { buildIndex } from "./search";
import * as invoiceMasukan from "./invoice-masukan/sec-error-faq";
import * as pettyCashExpenses from "./petty-cash-expenses/sec-error-faq";
import * as sparepartSelisihKirim from "./sparepart-selisih-kirim/sec-error-faq";
import * as fuelAlur from "./fuel-alur/sec-error-faq";
import * as fuelMaster from "./fuel-master/sec-error-faq";
import * as fuelCabang from "./fuel-cabang/sec-error-faq";
import * as fuelPurchaseOrder from "./fuel-purchase-order/sec-error-faq";
import * as fuelPenerimaan from "./fuel-penerimaan/sec-error-faq";
import * as fuelSolarKeluar from "./fuel-solar-keluar/sec-error-faq";
import * as fuelTransfer from "./fuel-transfer/sec-error-faq";
import * as fuelStok from "./fuel-stok/sec-error-faq";
import * as fuelSonding from "./fuel-sonding/sec-error-faq";
import * as fuelOpname from "./fuel-opname/sec-error-faq";
import * as fuelTutupBulan from "./fuel-tutup-bulan/sec-error-faq";
import * as fuelLaporan from "./fuel-laporan/sec-error-faq";
import { FORMS as fuelAlurForms } from "./fuel-alur/data";
import { FORMS as fuelMasterForms } from "./fuel-master/data";
import { FORMS as fuelCabangForms } from "./fuel-cabang/data";
import { FORMS as fuelPurchaseOrderForms } from "./fuel-purchase-order/data";
import { FORMS as fuelPenerimaanForms } from "./fuel-penerimaan/data";
import { FORMS as fuelSolarKeluarForms } from "./fuel-solar-keluar/data";
import { FORMS as fuelTransferForms } from "./fuel-transfer/data";
import { FORMS as fuelStokForms } from "./fuel-stok/data";
import { FORMS as fuelSondingForms } from "./fuel-sonding/data";
import { FORMS as fuelOpnameForms } from "./fuel-opname/data";
import { FORMS as fuelTutupBulanForms } from "./fuel-tutup-bulan/data";
import { FORMS as fuelLaporanForms } from "./fuel-laporan/data";

const extra = (m, forms) => ({ errors: m.ERRORS, faq: m.FAQ, forms });

/** Dimuat saat kotak pencarian pertama kali dipakai, supaya halaman tetap ringan. */
export const SEARCH_INDEX = buildIndex(DOCS, {
  "invoice-masukan": extra(invoiceMasukan),
  "petty-cash-expenses": extra(pettyCashExpenses),
  "sparepart-selisih-kirim": extra(sparepartSelisihKirim),
  "fuel-alur": extra(fuelAlur, fuelAlurForms),
  "fuel-master": extra(fuelMaster, fuelMasterForms),
  "fuel-cabang": extra(fuelCabang, fuelCabangForms),
  "fuel-purchase-order": extra(fuelPurchaseOrder, fuelPurchaseOrderForms),
  "fuel-penerimaan": extra(fuelPenerimaan, fuelPenerimaanForms),
  "fuel-solar-keluar": extra(fuelSolarKeluar, fuelSolarKeluarForms),
  "fuel-transfer": extra(fuelTransfer, fuelTransferForms),
  "fuel-stok": extra(fuelStok, fuelStokForms),
  "fuel-sonding": extra(fuelSonding, fuelSondingForms),
  "fuel-opname": extra(fuelOpname, fuelOpnameForms),
  "fuel-tutup-bulan": extra(fuelTutupBulan, fuelTutupBulanForms),
  "fuel-laporan": extra(fuelLaporan, fuelLaporanForms),
});
