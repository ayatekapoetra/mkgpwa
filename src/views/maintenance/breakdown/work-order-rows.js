'use client';

import Link from 'next/link';
import { Box, Button, Chip, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from '@mui/material';

import { calculateDuration, getWorkOrderStatusInfo, parseApiDate } from './utils';

const FINISHED_STATUSES = ['DONE', 'CLOSE'];

const formatDateTime = (value) => parseApiDate(value)?.format('DD MMM YYYY, HH:mm') || '-';

const technicianNames = (item) =>
  (item.teknisi || [])
    .filter((teknisi) => teknisi.aktif !== 'N')
    .map((teknisi) => teknisi.karyawan?.nama || teknisi.nama)
    .filter(Boolean)
    .join(', ');

/** Durasi perbaikan; WO yang sudah selesai tanpa waktu selesai tidak dihitung sampai sekarang. */
const repairDuration = (item) => (FINISHED_STATUSES.includes(item.status) && !item.ready_at ? '-' : calculateDuration(item.services_at, item.ready_at).text);

export const activeWorkOrders = (items) => (Array.isArray(items) ? items.filter((item) => item && item.aktif !== 'N') : []);

/** Teks panjang tetap satu baris; isi lengkapnya di tooltip. */
function ClippedText({ text, maxWidth }) {
  if (!text) return '-';
  return (
    <Tooltip title={text} arrow placement="top-start">
      <Typography variant="body2" noWrap sx={{ maxWidth }}>{text}</Typography>
    </Tooltip>
  );
}

/** Isi baris nested Daily Breakdown: work order milik satu breakdown (sudah ikut di respons daftar). */
export default function WorkOrderRows({ breakdownId, items }) {
  const workOrders = activeWorkOrders(items);
  if (!workOrders.length) return <Typography variant="body2" color="text.secondary">Belum ada work order pada breakdown ini.</Typography>;

  return (
    <Box sx={{ overflowX: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper' }}>
      <Table size="small" sx={{ '& th, & td': { whiteSpace: 'nowrap', px: 1.25 }, '& td': { typography: 'body2' } }} data-testid="work-order-table">
        <TableHead>
          <TableRow>
            <TableCell>Kode WO</TableCell>
            <TableCell>Problem issue</TableCell>
            <TableCell>Teknisi</TableCell>
            <TableCell>Mulai</TableCell>
            <TableCell>Selesai</TableCell>
            <TableCell>Durasi</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Aksi</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {workOrders.map((item) => {
            const status = getWorkOrderStatusInfo(item.status);
            return (
              <TableRow key={item.id} hover>
                <TableCell><Typography variant="body2" fontWeight={600}>{item.kode_wo || '-'}</Typography></TableCell>
                <TableCell><ClippedText text={(item.problem_issue || '').trim()} maxWidth={240} /></TableCell>
                <TableCell><ClippedText text={technicianNames(item)} maxWidth={160} /></TableCell>
                <TableCell>{formatDateTime(item.services_at)}</TableCell>
                <TableCell>{formatDateTime(item.ready_at)}</TableCell>
                <TableCell>{repairDuration(item)}</TableCell>
                <TableCell><Chip size="small" label={status.label} sx={{ bgcolor: status.bg, color: status.text, fontWeight: 600 }} /></TableCell>
                <TableCell align="center">
                  <Button size="small" component={Link} href={`/daily-breakdown/${breakdownId}/work-order/${item.id}`} aria-label={`Detail work order ${item.kode_wo || item.id}`}>Detail</Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Box>
  );
}
