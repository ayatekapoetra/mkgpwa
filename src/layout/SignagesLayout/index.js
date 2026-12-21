'use client';

import PropTypes from 'prop-types';

// PROJECT IMPORTS
import Loader from 'components/Loader';
import { useGetMenuMaster } from 'api/menu';
import { ViewModeProvider } from 'contexts/ViewModeContext';

// ==============================|| LAYOUTS - STRUCTURE ||============================== //
// SIGNAGE-VIEWMODE-001: ViewModeProvider dipasang di sini saja agar membungkus
// SEMUA 14 halaman /panel/* otomatis (route group (signageboard)), dan TIDAK
// memengaruhi halaman non-signage lain (AC-09).

const SignagesLayout = ({ children }) => {
  const { menuMasterLoading } = useGetMenuMaster();

  if (menuMasterLoading) return <Loader />;

  return <ViewModeProvider>{children}</ViewModeProvider>;
};

SignagesLayout.propTypes = {
  children: PropTypes.node
};
export default SignagesLayout;
