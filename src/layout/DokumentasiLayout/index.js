'use client';

import PropTypes from 'prop-types';
import { useState } from 'react';

// NEXT
import Link from 'next/link';

// MATERIAL - UI
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import GlobalStyles from '@mui/material/GlobalStyles';
import IconButton from '@mui/material/IconButton';

// PROJECT IMPORTS
import Sidebar from './Sidebar';
import SearchBox from './SearchBox';
import { APP_DEFAULT_PATH } from 'config';

// ASSETS
import { ArrowLeft, HambergerMenu } from 'iconsax-react';

const SIDEBAR_WIDTH = 288;
const HEADER_HEIGHT = 64;

const paper = { width: SIDEBAR_WIDTH, bgcolor: 'background.default', backgroundImage: 'none', borderRight: 1, borderColor: 'divider' };

// ==============================|| DOKUMENTASI LAYOUT ||============================== //

/** Kerangka halaman dokumentasi: menu samping, pencarian, dan isi. Terpisah dari layout kerja mkgapp. */
const DokumentasiLayout = ({ children }) => {
  const [open, setOpen] = useState(false);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.paper' }}>
      <GlobalStyles styles={{ '@media print': { '.MuiFab-root': { display: 'none !important' } } }} />

      <Drawer variant="permanent" sx={{ display: { xs: 'none', lg: 'block' }, displayPrint: 'none' }} PaperProps={{ sx: paper }}>
        <Sidebar headerHeight={HEADER_HEIGHT} />
      </Drawer>
      <Drawer
        variant="temporary"
        open={open}
        onClose={() => setOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', lg: 'none' }, displayPrint: 'none' }}
        PaperProps={{ sx: { ...paper, maxWidth: '85vw' } }}
      >
        <Sidebar headerHeight={HEADER_HEIGHT} onNavigate={() => setOpen(false)} />
      </Drawer>

      <Box sx={{ ml: { xs: 0, lg: `${SIDEBAR_WIDTH}px` }, '@media print': { ml: 0 } }}>
        <Box
          component="header"
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 1100,
            height: HEADER_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, sm: 2 },
            px: { xs: 1.5, sm: 4 },
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
            displayPrint: 'none'
          }}
        >
          <IconButton aria-label="Buka menu dokumentasi" onClick={() => setOpen(true)} sx={{ display: { lg: 'none' } }}>
            <HambergerMenu />
          </IconButton>
          <SearchBox />
          <Button
            component={Link}
            href={APP_DEFAULT_PATH}
            color="secondary"
            startIcon={<ArrowLeft size={16} />}
            sx={{ ml: 'auto', flexShrink: 0, textTransform: 'none', display: { xs: 'none', sm: 'inline-flex' } }}
          >
            Ke aplikasi
          </Button>
        </Box>
        <Box component="main" sx={{ px: { xs: 2, sm: 4 }, pt: { xs: 3, sm: 5 }, pb: 10 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

DokumentasiLayout.propTypes = {
  children: PropTypes.node
};

export default DokumentasiLayout;
