import PropTypes from 'prop-types';
import { useEffect } from 'react';

// NEXT
import { usePathname } from 'next/navigation';

// ==============================|| NAVIGATION - SCROLL TO TOP ||============================== //

const ScrollTop = ({ children }) => {
  const pathname = usePathname();

  useEffect(() => {
    // Alamat dengan #bagian (mis. tautan dokumentasi) harus berhenti di bagian itu, bukan di atas halaman.
    if (window.location.hash) return;
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  }, [pathname]);

  return children || null;
};

ScrollTop.propTypes = {
  children: PropTypes.node
};

export default ScrollTop;
