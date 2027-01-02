import { DOCS } from "./registry";
import { buildIndex } from "./search";
import * as invoiceMasukan from "./invoice-masukan/sec-error-faq";
import * as pettyCash from "./petty-cash-expenses/sec-error-faq";
import * as tutupSelisih from "./sparepart-selisih-kirim/sec-error-faq";

const extra = (m) => ({ errors: m.ERRORS, faq: m.FAQ });

/** Dimuat saat kotak pencarian pertama kali dipakai, supaya halaman tetap ringan. */
export const SEARCH_INDEX = buildIndex(DOCS, {
  "invoice-masukan": extra(invoiceMasukan),
  "petty-cash-expenses": extra(pettyCash),
  "sparepart-selisih-kirim": extra(tutupSelisih),
});
