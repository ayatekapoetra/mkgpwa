import PropTypes from 'prop-types';

// PROJECT IMPORTS
import DokumentasiLayout from 'layout/DokumentasiLayout';

export const metadata = {
  title: { default: 'Dokumentasi MKGAPP', template: '%s - Dokumentasi MKGAPP' }
};

// ==============================|| DOKUMENTASI LAYOUT ||============================== //

// Dibuka di tab baru dari menu Dokumentasi; login tetap dijaga middleware.
export default function Layout({ children }) {
  return <DokumentasiLayout>{children}</DokumentasiLayout>;
}

Layout.propTypes = {
  children: PropTypes.node
};
