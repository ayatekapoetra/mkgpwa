'use client';

import Link from 'next/link';
import { Button, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';

import { date, money } from './presentation';
import { StatusChip } from './shared';

/** Kontrak yang menerima pembayaran angsuran. */
export const PAYABLE_CONTRACT_STATUSES = ['ACTIVE', 'RESTRUCTURED', 'SUSPENDED', 'SETTLEMENT_PENDING'];

/** Angsuran yang masih bisa dibayar (terjadwal, jatuh tempo, terlambat, dibayar sebagian). */
export const isPayableInstallment = (item) => !['RESTRUCTURED', 'PAID', 'WAIVED', 'CANCELLED'].includes(item.status) && Number(item.outstanding_amount) > 0;

/** User boleh membuat instruksi pembayaran dan kontraknya masih menerima pembayaran. */
export const canPayContract = (contract, permissions) => Boolean(permissions?.can_create_payment_instruction) && PAYABLE_CONTRACT_STATUSES.includes(contract?.status);

/** Form instruksi pembayaran yang sudah terisi kontrak (dan angsuran) terpilih. */
export const payHref = (contract, installmentId) => `/asset-payment-instructions/create?purchase=${contract.purchase_id || contract.asset_purchase_id}&contract=${contract.id}${installmentId ? `&installment=${installmentId}` : ''}`;

/** Tabel angsuran kontrak (detail kontrak & baris nested daftar kontrak). Teks satu baris; pembungkusnya yang bergulir horizontal. */
export default function InstallmentList({ contract, rows, stickyHeader = false, canPay = false }) {
  const currency = contract.currency_code;
  return (
    <Table size="small" stickyHeader={stickyHeader} sx={{ '& th, & td': { whiteSpace: 'nowrap', px: 1.25 }, '& th.MuiTableCell-stickyHeader': { position: 'sticky' } /* tema memaksa relative */ }}>
      <TableHead>
        <TableRow>
          <TableCell>No</TableCell>
          <TableCell>Jatuh tempo</TableCell>
          <TableCell align="right">Pokok</TableCell>
          <TableCell align="right">Bunga</TableCell>
          <TableCell align="right">Angsuran</TableCell>
          <TableCell align="right">Sisa</TableCell>
          <TableCell>Status</TableCell>
          {canPay && <TableCell align="center">Aksi</TableCell>}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((item) => (
          <TableRow key={item.id}>
            <TableCell>{item.installment_number}</TableCell>
            <TableCell>{date(item.due_date)}</TableCell>
            <TableCell align="right">{money(item.principal_amount, currency)}</TableCell>
            <TableCell align="right">{money(item.interest_amount, currency)}</TableCell>
            <TableCell align="right">{money(item.total_due, currency)}</TableCell>
            <TableCell align="right">{money(item.outstanding_amount, currency)}</TableCell>
            <TableCell><StatusChip status={item.status} /></TableCell>
            {canPay && (
              <TableCell align="center">
                {isPayableInstallment(item) && <Button size="small" component={Link} href={payHref(contract, item.id)} aria-label={`Bayar angsuran ke-${item.installment_number}`}>Bayar</Button>}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
