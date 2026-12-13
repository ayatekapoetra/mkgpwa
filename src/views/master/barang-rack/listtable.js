'use client';

import Link from 'next/link';
import React, { useState, useMemo } from 'react';
import { useReactTable, getCoreRowModel, flexRender } from '@tanstack/react-table';

import { Box, Chip, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography, styled, IconButton } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

import { Edit, Warning2, BoxSearch } from 'iconsax-react';

import { SO_STATUS, formatDate, formatNumber, daysToDue, fromNow } from './utils';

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

function FillCell({ count, max }) {
  const theme = useTheme();
  if (!count) {
    return (
      <Typography variant="caption" color="text.disabled">
        Kosong
      </Typography>
    );
  }
  const pct = Math.min(100, (count / Math.max(1, max)) * 100);
  return (
    <Stack spacing={0.5} sx={{ width: '100%' }}>
      <Typography variant="body2" fontWeight={700}>
        {formatNumber(count)} <Typography component="span" variant="caption" color="text.secondary">item</Typography>
      </Typography>
      <Box sx={{ height: 5, borderRadius: 999, bgcolor: alpha(theme.palette.success.main, 0.12) }}>
        <Box sx={{ width: `${pct}%`, height: '100%', borderRadius: 999, bgcolor: 'success.main' }} />
      </Box>
    </Stack>
  );
}

function SoCell({ row }) {
  const meta = SO_STATUS[row.so_status] || SO_STATUS.not_required;
  const due = daysToDue(row.next_due_at);
  let detail = meta.hint;
  if (row.so_status !== 'not_required') {
    detail = `Cycle ${row.cycle_time_days} hari · terakhir SO ${formatDate(row.last_opname_at)}`;
    if (due !== null) detail += due >= 0 ? ` · jatuh tempo ${due} hari lagi` : ` · lewat ${Math.abs(due)} hari`;
  }
  return (
    <Tooltip title={detail}>
      <Chip
        size="small"
        color={meta.color}
        variant={row.so_status === 'not_required' ? 'outlined' : 'light'}
        label={row.so_status === 'ok' && due !== null ? `${meta.label} · ${due}h` : meta.label}
      />
    </Tooltip>
  );
}

export default function ListTableBarangRack({ data = { data: [] } }) {
  const theme = useTheme();
  const tableData = useMemo(() => (Array.isArray(data.data) ? data.data : []), [data]);
  const maxItem = useMemo(() => Math.max(1, ...tableData.map((r) => r.item_count || 0)), [tableData]);

  const columns = useMemo(
    () => [
      {
        header: 'ACT',
        accessorKey: 'index',
        size: 30,
        enableResizing: true,
        cell: ({ row }) => {
          const { id } = row.original;
          return (
            <Box sx={{ width: 20, textAlign: 'center' }}>
              <IconButton variant="dashed" color="primary" component={Link} href={`/barang-rack/${id}`}>
                <Edit />
              </IconButton>
            </Box>
          );
        }
      },
      {
        header: 'Kode Rack',
        accessorKey: 'kode',
        size: 150,
        minSize: 130,
        cell: ({ row }) => {
          const { kode, is_duplicate } = row.original;
          return (
            <Stack direction="row" spacing={0.75} alignItems="center">
              <Box
                sx={{
                  px: 1,
                  py: 0.25,
                  borderRadius: 1,
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: 13,
                  letterSpacing: 0.4,
                  color: 'primary.dark',
                  bgcolor: alpha(theme.palette.primary.main, 0.08),
                  border: '1px solid',
                  borderColor: alpha(theme.palette.primary.main, 0.2)
                }}
              >
                {kode || '-'}
              </Box>
              {is_duplicate ? (
                <Tooltip title="Kode ini dipakai lebih dari satu rack aktif di gudang yang sama">
                  <Box sx={{ display: 'flex', color: 'warning.main' }}>
                    <Warning2 size={16} variant="Bold" />
                  </Box>
                </Tooltip>
              ) : null}
            </Stack>
          );
        }
      },
      {
        header: 'Nama Rack',
        accessorKey: 'nama',
        size: 240,
        minSize: 160,
        cell: (info) => <Typography variant="subtitle1" noWrap>{info.getValue() || '-'}</Typography>
      },
      {
        header: 'Gudang',
        accessorKey: 'gudang_kode',
        size: 200,
        minSize: 140,
        cell: ({ row }) => (
          <Stack sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {row.original.gudang_kode || '-'}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {row.original.gudang_nama || '-'}
            </Typography>
          </Stack>
        )
      },
      {
        header: 'Isi Rack',
        accessorKey: 'item_count',
        size: 140,
        minSize: 110,
        cell: ({ row }) => <FillCell count={row.original.item_count} max={maxItem} />
      },
      {
        header: 'Status SO',
        accessorKey: 'so_status',
        size: 150,
        minSize: 120,
        cell: ({ row }) => <SoCell row={row.original} />
      },
      {
        header: 'Dibuat',
        accessorKey: 'created_at',
        size: 130,
        minSize: 110,
        cell: (info) => (
          <Tooltip title={formatDate(info.getValue(), 'DD MMM YYYY HH:mm')}>
            <Typography variant="caption" color="text.secondary">
              {info.getValue() ? fromNow(info.getValue()) : '-'}
            </Typography>
          </Tooltip>
        )
      }
    ],
    [maxItem, theme]
  );

  const [columnSizing, setColumnSizing] = useState({});
  const [columnSizingInfo, setColumnSizingInfo] = useState({});

  const table = useReactTable({
    data: tableData,
    columns,
    columnResizeMode: 'onChange',
    state: {
      columnSizing,
      columnSizingInfo
    },
    onColumnSizingChange: setColumnSizing,
    onColumnSizingInfoChange: setColumnSizingInfo,
    getCoreRowModel: getCoreRowModel(),
    defaultColumn: {
      minSize: 60
    }
  });

  return (
    <Paper
      sx={{
        width: '100%',
        overflowX: 'auto',
        boxShadow: 'none',
        border: '1px solid',
        borderColor: 'divider'
      }}
    >
      <Table
        sx={{
          tableLayout: 'fixed',
          minWidth: 1000
        }}
      >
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
                    '&:hover': {
                      backgroundColor: 'action.hover'
                    }
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      height: '100%',
                      overflow: 'hidden'
                    }}
                  >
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
              <TableCell colSpan={columns.length} sx={{ py: 6, borderBottom: 0 }}>
                <Stack alignItems="center" spacing={1} color="text.secondary">
                  <BoxSearch size={36} variant="Bulk" />
                  <Typography variant="body2" color="text.secondary">
                    Tidak ada rack yang cocok dengan filter
                  </Typography>
                </Stack>
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                hover
                sx={{
                  '&:last-child td': { borderBottom: 0 }
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    sx={{
                      padding: '10px 16px',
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
