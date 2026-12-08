'use client';

import { useMemo } from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

import { FUEL_BRANCH_URL, findFuelTransaksiTabs, getActiveFuelTabUrl, useGetMenu, withFuelBranchTab } from 'api/menu';
import { useMyBranches } from 'api/fuel-management';
import { NO_BRANCH_MESSAGE, normalizeMyBranches } from './branches/utils';

// FUEL-005 REV-3: tab menu "Transaksi" (PO, Penerimaan, Solar Keluar, Transfer, Stok Solar).
// Tab diambil dari user-menu (izin dari BE), bukan hard-code. Hanya dipasang di halaman daftar.
export default function FuelTransaksiTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const { menu } = useGetMenu();
  const { raw: myRaw } = useMyBranches();

  // FUEL-008: tab "Cabang" selalu pertama (hanya bila user punya tab Transaksi lain).
  const tabs = useMemo(() => withFuelBranchTab(findFuelTransaksiTabs(menu?.children)), [menu]);
  const active = getActiveFuelTabUrl(tabs, pathname);
  const my = useMemo(() => normalizeMyBranches(myRaw), [myRaw]);
  const notice = !myRaw || active === FUEL_BRANCH_URL ? '' : my.none ? NO_BRANCH_MESSAGE : '';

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
      {notice && (
        <Alert severity="warning" sx={{ my: 1.5 }} data-testid="fuel-branch-notice">
          {notice}{' '}
          <NextLink href={FUEL_BRANCH_URL} style={{ fontWeight: 600 }}>
            Buka tab Cabang
          </NextLink>
        </Alert>
      )}
    </Box>
  );
}
