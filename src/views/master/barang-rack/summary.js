'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';
import { alpha, useTheme } from '@mui/material/styles';

import { Box1, BoxTick, Danger, Layer, Building3, Ranking, CloseCircle } from 'iconsax-react';

import { formatNumber } from './utils';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

function Panel({ children, sx }) {
  return (
    <Box
      sx={{
        height: '100%',
        p: 2,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        ...sx
      }}
    >
      {children}
    </Box>
  );
}

function KpiCard({ color = 'primary', icon, label, value, caption, loading, children }) {
  const theme = useTheme();
  const main = theme.palette[color]?.main || theme.palette.primary.main;

  return (
    <Panel
      sx={{
        position: 'relative',
        overflow: 'hidden',
        background: `linear-gradient(135deg, ${alpha(main, 0.1)} 0%, ${alpha(main, 0.02)} 60%, ${theme.palette.background.paper} 100%)`
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          right: -18,
          top: -18,
          width: 96,
          height: 96,
          borderRadius: '50%',
          bgcolor: alpha(main, 0.08)
        }}
      />
      <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ position: 'relative' }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 1.5,
            display: 'grid',
            placeItems: 'center',
            color: main,
            bgcolor: alpha(main, 0.14),
            flexShrink: 0
          }}
        >
          {icon}
        </Box>
        <Stack spacing={0.25} sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: 600 }}>
            {label}
          </Typography>
          {loading ? (
            <Skeleton width={80} height={36} />
          ) : (
            <Typography variant="h3" fontWeight={800} sx={{ lineHeight: 1.2 }}>
              {value}
            </Typography>
          )}
          {caption ? (
            <Typography variant="caption" color="text.secondary" noWrap>
              {caption}
            </Typography>
          ) : null}
        </Stack>
      </Stack>
      {children ? <Box sx={{ mt: 1.5, position: 'relative' }}>{children}</Box> : null}
    </Panel>
  );
}

function UtilBar({ terisi = 0, total = 0 }) {
  const theme = useTheme();
  const pct = total > 0 ? (terisi / total) * 100 : 0;
  return (
    <Stack spacing={0.75}>
      <Box sx={{ height: 8, borderRadius: 999, bgcolor: alpha(theme.palette.success.main, 0.14), overflow: 'hidden' }}>
        <Box
          sx={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: 999,
            background: `linear-gradient(90deg, ${theme.palette.success.light}, ${theme.palette.success.main})`,
            transition: 'width .6s ease'
          }}
        />
      </Box>
      <Stack direction="row" justifyContent="space-between">
        <Typography variant="caption" color="success.main" fontWeight={600}>
          {formatNumber(terisi)} terisi
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {formatNumber(Math.max(0, total - terisi))} kosong
        </Typography>
      </Stack>
    </Stack>
  );
}

export default function BarangRackSummary({ summary, loading, params, setParams }) {
  const theme = useTheme();
  const s = summary || {};
  const perGudang = Array.isArray(s.per_gudang) ? s.per_gudang : [];
  const topRacks = Array.isArray(s.top_racks) ? s.top_racks : [];
  const avgItem = s.terisi > 0 ? s.item_slot / s.terisi : 0;
  const maxTop = Math.max(1, ...topRacks.map((r) => r.item_count));

  const applyFilter = (patch) => setParams((prev) => ({ ...prev, ...patch, page: 1 }));

  const chart = useMemo(() => {
    const rows = perGudang.slice(0, 12);
    return {
      height: Math.max(220, rows.length * 34 + 70),
      series: [
        { name: 'Terisi', data: rows.map((r) => r.terisi) },
        { name: 'Kosong', data: rows.map((r) => r.kosong) }
      ],
      options: {
        chart: {
          type: 'bar',
          stacked: true,
          toolbar: { show: false },
          fontFamily: theme.typography.fontFamily,
          events: {
            dataPointSelection: (_e, _ctx, cfg) => {
              const row = rows[cfg?.dataPointIndex];
              if (row?.gudang_id) applyFilter({ gudang_id: String(row.gudang_id) });
            }
          }
        },
        plotOptions: { bar: { horizontal: true, barHeight: '62%', borderRadius: 4, borderRadiusApplication: 'end' } },
        colors: [theme.palette.success.main, alpha(theme.palette.secondary.main, 0.35)],
        dataLabels: { enabled: false },
        xaxis: {
          categories: rows.map((r) => r.gudang_kode),
          labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } },
          axisBorder: { show: false },
          axisTicks: { show: false }
        },
        yaxis: { labels: { style: { colors: theme.palette.text.primary, fontSize: '12px', fontWeight: 600 } } },
        grid: { borderColor: theme.palette.divider, strokeDashArray: 4, xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
        legend: { position: 'top', horizontalAlign: 'right', labels: { colors: theme.palette.text.secondary }, markers: { radius: 12 } },
        tooltip: {
          theme: theme.palette.mode,
          shared: true,
          intersect: false,
          x: { formatter: (_v, { dataPointIndex }) => `${rows[dataPointIndex]?.gudang_kode} · ${rows[dataPointIndex]?.gudang_nama}` },
          y: { formatter: (v) => `${formatNumber(v)} rack` }
        },
        states: { active: { filter: { type: 'none' } } }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perGudang, theme]);

  return (
    <Stack spacing={2} sx={{ p: 2, pb: 0 }}>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            color="primary"
            icon={<Box1 size={22} variant="Bulk" />}
            label="Rack Aktif"
            value={formatNumber(s.total)}
            loading={loading}
            caption={`${formatNumber(s.gudang_count)} gudang · +${formatNumber(s.baru_30_hari)} baru (30 hari)`}
          >
            <Typography variant="caption" color="text.secondary">
              {formatNumber(s.nonaktif)} rack nonaktif (soft delete)
            </Typography>
          </KpiCard>
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            color="success"
            icon={<BoxTick size={22} variant="Bulk" />}
            label="Utilisasi Rack"
            value={`${formatNumber(s.utilisasi, 1)}%`}
            loading={loading}
          >
            <UtilBar terisi={s.terisi || 0} total={s.total || 0} />
          </KpiCard>
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            color="info"
            icon={<Layer size={22} variant="Bulk" />}
            label="Slot Item Tersimpan"
            value={formatNumber(s.item_slot)}
            loading={loading}
            caption={`Rata-rata ${formatNumber(avgItem, 1)} jenis barang / rack terisi`}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <KpiCard
            color={s.duplikat > 0 || s.locked > 0 ? 'warning' : 'success'}
            icon={<Danger size={22} variant="Bulk" />}
            label="Perlu Perhatian"
            value={formatNumber((s.duplikat || 0) + (s.locked || 0))}
            loading={loading}
          >
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Tooltip title="Kode rack sama dalam satu gudang — klik untuk menampilkan">
                <Chip
                  size="small"
                  clickable
                  color={params.duplikat === 'Y' ? 'warning' : 'default'}
                  variant={params.duplikat === 'Y' ? 'filled' : 'outlined'}
                  label={`${formatNumber(s.duplikat)} kode duplikat`}
                  onClick={() => applyFilter({ duplikat: params.duplikat === 'Y' ? '' : 'Y' })}
                />
              </Tooltip>
              <Tooltip title={`${formatNumber(s.wajib_so)} rack memiliki cycle time SO — klik untuk menampilkan yang jatuh tempo`}>
                <Chip
                  size="small"
                  clickable
                  color={params.so_status === 'locked' ? 'error' : 'default'}
                  variant={params.so_status === 'locked' ? 'filled' : 'outlined'}
                  label={`${formatNumber(s.locked)} wajib SO`}
                  onClick={() => applyFilter({ so_status: params.so_status === 'locked' ? '' : 'locked' })}
                />
              </Tooltip>
            </Stack>
          </KpiCard>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} md={8}>
          <Panel>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Building3 size={18} color={theme.palette.primary.main} variant="Bulk" />
                <Stack>
                  <Typography variant="subtitle1">Sebaran Rack per Gudang</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Klik bar untuk memfilter tabel berdasarkan gudang
                  </Typography>
                </Stack>
              </Stack>
              {params.gudang_id ? (
                <Chip
                  size="small"
                  color="primary"
                  label="Semua gudang"
                  onDelete={() => applyFilter({ gudang_id: '' })}
                  deleteIcon={<CloseCircle size={16} />}
                />
              ) : null}
            </Stack>
            {loading ? (
              <Skeleton variant="rounded" height={220} />
            ) : perGudang.length ? (
              <ReactApexChart type="bar" height={chart.height} series={chart.series} options={chart.options} />
            ) : (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <Typography color="text.secondary">Belum ada data rack</Typography>
              </Box>
            )}
            {perGudang.length > 12 ? (
              <Typography variant="caption" color="text.secondary">
                Menampilkan 12 dari {perGudang.length} gudang dengan rack terbanyak
              </Typography>
            ) : null}
          </Panel>
        </Grid>
        <Grid item xs={12} md={4}>
          <Panel>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
              <Ranking size={18} color={theme.palette.warning.main} variant="Bulk" />
              <Stack>
                <Typography variant="subtitle1">Rack Terpadat</Typography>
                <Typography variant="caption" color="text.secondary">
                  Berdasarkan jumlah jenis barang
                </Typography>
              </Stack>
            </Stack>
            {loading ? (
              <Stack spacing={1.5}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} variant="rounded" height={38} />
                ))}
              </Stack>
            ) : topRacks.length ? (
              <Stack spacing={0.5}>
                {topRacks.map((rack, idx) => (
                  <ButtonBase
                    key={rack.id}
                    component={Link}
                    href={`/barang-rack/${rack.id}`}
                    sx={{
                      display: 'block',
                      textAlign: 'left',
                      borderRadius: 1.5,
                      px: 1,
                      py: 0.75,
                      '&:hover': { bgcolor: 'action.hover' }
                    }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 12,
                          fontWeight: 700,
                          color: idx === 0 ? 'warning.contrastText' : 'text.secondary',
                          bgcolor: idx === 0 ? 'warning.main' : 'action.selected',
                          flexShrink: 0
                        }}
                      >
                        {idx + 1}
                      </Box>
                      <Stack sx={{ flex: 1, minWidth: 0 }} spacing={0.5}>
                        <Stack direction="row" justifyContent="space-between" spacing={1}>
                          <Typography variant="body2" fontWeight={700} noWrap sx={{ fontFamily: 'monospace' }}>
                            {rack.kode}
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.75, fontFamily: 'inherit' }}>
                              {rack.gudang_kode}
                            </Typography>
                          </Typography>
                          <Typography variant="caption" fontWeight={700} color="primary.main" sx={{ flexShrink: 0 }}>
                            {formatNumber(rack.item_count)} item
                          </Typography>
                        </Stack>
                        <Box sx={{ height: 5, borderRadius: 999, bgcolor: alpha(theme.palette.primary.main, 0.1) }}>
                          <Box
                            sx={{
                              width: `${(rack.item_count / maxTop) * 100}%`,
                              height: '100%',
                              borderRadius: 999,
                              bgcolor: 'primary.main'
                            }}
                          />
                        </Box>
                      </Stack>
                    </Stack>
                  </ButtonBase>
                ))}
              </Stack>
            ) : (
              <Box sx={{ py: 6, textAlign: 'center' }}>
                <Typography color="text.secondary">Belum ada rack berisi stok</Typography>
              </Box>
            )}
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}
