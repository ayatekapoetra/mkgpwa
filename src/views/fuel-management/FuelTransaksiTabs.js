'use client';

import { useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

import { findFuelTransaksiTabs, getActiveFuelTabUrl, useGetMenu } from 'api/menu';

// FUEL-005 REV-3: tab menu "Transaksi" (PO, Penerimaan, Solar Keluar, Transfer, Stok Solar).
// Tab diambil dari user-menu (izin dari BE), bukan hard-code. Hanya dipasang di halaman daftar.
export default function FuelTransaksiTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const { menu } = useGetMenu();

  const tabs = useMemo(() => findFuelTransaksiTabs(menu?.children), [menu]);
  const active = getActiveFuelTabUrl(tabs, pathname);

  if (!tabs.length) return null;

  return (
    <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, maxWidth: '100%' }} data-testid="fuel-transaksi-tabs">
      <Tabs
        value={active || false}
        onChange={(_e, url) => router.push(url)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        aria-label="Transaksi Solar"
      >
        {tabs.map((tab) => (
          <Tab key={tab.url} value={tab.url} label={tab.title} sx={{ textTransform: 'none' }} />
        ))}
      </Tabs>
    </Box>
  );
}
