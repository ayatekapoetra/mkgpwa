'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';

import MainCard from 'components/MainCard';
import { useFuelAccess } from 'api/fuel-management';
import { TABS, resolveTab } from './utils';
import MasterTab from './master-tab';
import BranchTab from './branch-tab'; // FUEL-008
import SoundingSettingsCard from '../soundings/settings-card'; // FUEL-007

// Ruang kanan agar tombol FAB tema tidak menimpa tepi tabel (pola PRESENTATION_FAB_SAFE_PX di production-monitoring).
const FAB_SAFE_PX = 80;

function FuelMasterContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = resolveTab(searchParams.get('tab'));
  const { access, accessLoading, accessError } = useFuelAccess();

  const changeTab = useCallback(
    (_, value) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', value);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  return (
    <MainCard content={false}>
      <Box sx={{ px: { xs: 2, md: 3 }, pt: 2.5 }}>
        <Typography variant="h4" component="h1" sx={{ mb: 1.5 }}>
          Master Fuel Management
        </Typography>
        <Tabs value={tab} onChange={changeTab} variant="scrollable" scrollButtons="auto" aria-label="Tab master fuel management">
          {TABS.map((t) => (
            <Tab key={t.key} value={t.key} label={t.label} id={`fuel-tab-${t.key}`} aria-controls={`fuel-panel-${t.key}`} />
          ))}
        </Tabs>
      </Box>
      <Box sx={{ p: { xs: 2, md: 3 }, pr: { xs: 2, md: `${FAB_SAFE_PX}px` } }} role="tabpanel" id={`fuel-panel-${tab}`} aria-labelledby={`fuel-tab-${tab}`}>
        {accessError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Gagal memuat hak akses. Muat ulang halaman atau hubungi admin.
          </Alert>
        )}
        {!accessLoading && access && !access.read ? (
          <Alert severity="warning">Anda tidak memiliki izin melihat Master Fuel Management.</Alert>
        ) : (
          <>
            {tab === 'cabang' ? <BranchTab access={access} /> : <MasterTab key={tab} tab={tab} access={access} />}
            {/* FUEL-008: Pengaturan Sonding dipindah ke BAWAH tabel tangki & panel kalibrasi (isi tidak berubah). */}
            {tab === 'tangki' && (
              <Box sx={{ mt: 2 }}>
                <SoundingSettingsCard access={access} />
              </Box>
            )}
          </>
        )}
      </Box>
    </MainCard>
  );
}

export default function FuelMasterScreen() {
  return (
    <Suspense fallback={null}>
      <FuelMasterContent />
    </Suspense>
  );
}
