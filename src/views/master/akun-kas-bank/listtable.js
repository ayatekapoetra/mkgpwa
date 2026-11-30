'use client';

import Link from 'next/link';
import { useState, useMemo } from 'react';
import { useReactTable, getCoreRowModel, flexRender } from '@tanstack/react-table';

import { Box, Chip, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography, styled, IconButton } from '@mui/material';

import { Edit } from 'iconsax-react';
import { AKUN_TYPES, KEU_MAPPING_STATUS } from 'api/akun-kas-bank';

const ResizeHandle = styled('div')(({ theme, isresizing }) => ({
  position: 'absolute',
  right: 0,
  top: 0,
  height: '100%',
  width: '6px',
  backgroundColor: isresizing ? theme.palette.primary.main : 'transparent',
  cursor: 'col-resize',
  userSelect: 'none',
  touchAction: 'none',
  zIndex: 1,
  transition: 'background-color 0.2s ease',
  '&:hover': {
    backgroundColor: theme.palette.primary.light
  }
}));

export const KEU_STATUS = {
  VALID: { label: 'Terpetakan', color: 'success' },
  KOSONG: { label: 'Belum diisi', color: 'warning' },
  TIDAK_DITEMUKAN: { label: 'Kode tidak ditemukan', color: 'error' },
  TIDAK_AKTIF: { label: 'Akun KEU tidak aktif', color: 'error' },
  BELUM_DIVERIFIKASI: { label: 'Belum diverifikasi', color: 'info' }
};

/**
 * Status gabungan: masalah kode di master (tidak ditemukan / tidak aktif) diutamakan,
 * lalu kondisi mapping di mkgkeu, lalu status kode saja.
 */
export const mappingStatusOf = (row) => {
  if (['TIDAK_DITEMUKAN', 'TIDAK_AKTIF'].includes(row?.keu_status)) return KEU_STATUS[row.keu_status];
  const mapping = KEU_MAPPING_STATUS[row?.keu_mapping?.status];
  return mapping || KEU_STATUS[row?.keu_status] || KEU_STATUS.KOSONG;
};

export const formatSaldo = (value) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0);

export default function ListTableAkunKasBank({ type = 'bank', data = [] }) {
  const cfg = AKUN_TYPES[type];
  const tableData = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const columns = useMemo(() => {
    const textCell = (info) => <Typography variant="subtitle1">{info.getValue() || '-'}</Typography>;
    const cols = [
      {
        header: 'ACT',
        accessorKey: 'index',
        size: 30,
        cell: ({ row }) => (
          <Box sx={{ width: 20, textAlign: 'center' }}>
            <IconButton variant="dashed" color="primary" component={Link} href={`${cfg.path}/${row.original.id}`}>
              <Edit />
            </IconButton>
          </Box>
        )
      },
      {
        header: 'Unit Bisnis',
        accessorKey: 'bisnis_initial',
        size: 110,
        minSize: 90,
        cell: (info) => <Typography variant="subtitle1">{info.getValue() || info.row.original.bisnis_name || '-'}</Typography>
      }
    ];

    if (type === 'bank') {
      cols.push(
        { header: 'Initial', accessorKey: 'initial', size: 80, minSize: 80, cell: textCell },
        { header: 'Nama Bank', accessorKey: 'name', size: 200, minSize: 160, cell: textCell },
        { header: 'No. Rekening', accessorKey: 'rekening', size: 150, minSize: 130, cell: (info) => info.getValue() || '-' }
      );
    } else {
      cols.push({ header: 'Nama Kas', accessorKey: 'name', size: 220, minSize: 180, cell: textCell });
    }

    cols.push(
      {
        header: 'Akun KEU',
        accessorKey: 'keu_coa_code',
        size: 220,
        minSize: 180,
        cell: ({ row }) => {
          const { keu_coa_code: code, keu_coa_name: name } = row.original;
          if (!code) return '-';
          return (
            <Stack spacing={0}>
              <Typography variant="subtitle1">{code}</Typography>
              {name ? (
                <Typography variant="caption" color="text.secondary">
                  {name}
                </Typography>
              ) : null}
            </Stack>
          );
        }
      },
      {
        header: 'Status Mapping',
        accessorKey: 'keu_status',
        size: 170,
        minSize: 150,
        cell: ({ row }) => {
          const status = mappingStatusOf(row.original);
          return (
            <Chip
              size="small"
              variant="light"
              color={status.color}
              label={status.label}
              title={row.original.keu_mapping?.warning || undefined}
            />
          );
        }
      },
      {
        header: 'Saldo',
        accessorKey: 'saldo_rill',
        size: 140,
        minSize: 120,
        cell: (info) => <Typography sx={{ textAlign: 'right' }}>{formatSaldo(info.getValue())}</Typography>
      },
      {
        header: 'Aktif',
        accessorKey: 'aktif',
        size: 80,
        minSize: 80,
        cell: (info) =>
          info.getValue() === 'Y' ? (
            <Chip size="small" variant="light" color="success" label="Aktif" />
          ) : (
            <Chip size="small" variant="light" color="secondary" label="Nonaktif" />
          )
      }
    );
    return cols;
  }, [cfg.path, type]);

  const [columnSizing, setColumnSizing] = useState({});
  const [columnSizingInfo, setColumnSizingInfo] = useState({});

  const table = useReactTable({
    data: tableData,
    columns,
    columnResizeMode: 'onChange',
    state: { columnSizing, columnSizingInfo },
    onColumnSizingChange: setColumnSizing,
    onColumnSizingInfoChange: setColumnSizingInfo,
    getCoreRowModel: getCoreRowModel(),
    defaultColumn: { minSize: 60 }
  });

  return (
    <Paper sx={{ width: '100%', overflowX: 'auto', boxShadow: 'none', border: '1px solid', borderColor: 'divider' }}>
      <Table sx={{ tableLayout: 'fixed', minWidth: '100%' }}>
        <TableHead>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableCell
                  key={header.id}
                  colSpan={header.colSpan}
                  sx={{
                    position: 'relative',
                    width: header.getSize(),
                    minWidth: header.column.columnDef.minSize,
                    fontWeight: 'bold',
                    backgroundColor: 'background.paper',
                    borderBottom: '2px solid',
                    borderColor: 'divider',
                    padding: '12px 16px',
                    '&:hover': { backgroundColor: 'action.hover' }
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', height: '100%', overflow: 'hidden' }}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getCanResize() && (
                      <ResizeHandle
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        isresizing={header.column.getIsResizing() ? 'true' : undefined}
                      />
                    )}
                  </Box>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableHead>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body2" color="text.secondary">
                  Tidak ada data {cfg.title.toLowerCase()}
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    sx={{
                      padding: '12px 16px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      width: cell.column.getSize(),
                      minWidth: cell.column.columnDef.minSize,
                      borderBottom: '1px solid',
                      borderColor: 'divider'
                    }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Paper>
  );
}
