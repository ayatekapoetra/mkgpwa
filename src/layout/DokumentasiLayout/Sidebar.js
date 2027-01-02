import PropTypes from 'prop-types';
import { Fragment } from 'react';

// NEXT
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// MATERIAL - UI
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// PROJECT IMPORTS
import { APP_DEFAULT_PATH } from 'config';
import { DOC_GROUPS, DOCS_HOME, docFromPath, docHref } from 'views/dokumentasi/registry';
import useActiveSection from './useActiveSection';

// ASSETS
import { ArrowLeft, Home2 } from 'iconsax-react';

const rowSx = (on) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 1.25,
  px: 1.5,
  py: 1,
  borderRadius: 1,
  fontSize: '0.875rem',
  fontWeight: on ? 600 : 400,
  color: on ? 'primary.main' : 'text.primary',
  textDecoration: 'none',
  '&:hover': { bgcolor: 'action.hover' },
  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 }
});

const NO_SECTIONS = [];

// ==============================|| DOKUMENTASI LAYOUT - MENU SAMPING ||============================== //

const Sidebar = ({ headerHeight, onNavigate }) => {
  const pathname = usePathname();
  const current = docFromPath(pathname);
  const active = useActiveSection(current ? current.sections.map((s) => s.id) : NO_SECTIONS);

  return (
    <>
      <Box
        component={Link}
        href={DOCS_HOME}
        onClick={onNavigate}
        sx={{ height: headerHeight, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 1.25, px: 2.5, color: 'text.primary', textDecoration: 'none' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/images/mkg-sm.png" alt="" width="36" height="34" />
        <Typography variant="subtitle1" component="span">
          Dokumentasi MKGAPP
        </Typography>
      </Box>

      <Box component="nav" aria-label="Daftar dokumentasi" sx={{ flex: 1, overflowY: 'auto', px: 1.25, pt: 1, pb: 4 }}>
        <Box component={Link} href={DOCS_HOME} onClick={onNavigate} aria-current={pathname === DOCS_HOME ? 'page' : undefined} sx={rowSx(pathname === DOCS_HOME)}>
          <Home2 size={18} variant="Bulk" />
          Beranda
        </Box>

        {DOC_GROUPS.map((group) => (
          <Fragment key={group.menu}>
            <Typography component="h2" variant="caption" color="text.secondary" sx={{ px: 1.5, mt: 2.5, mb: 0.5, fontWeight: 600 }}>
              {group.menu}
            </Typography>
            {group.docs.map((doc) => {
              const on = doc === current;
              const Icon = doc.icon;
              return (
                <Fragment key={doc.slug}>
                  <Box component={Link} href={docHref(doc.slug)} onClick={onNavigate} aria-current={on ? 'page' : undefined} sx={rowSx(on)}>
                    <Icon size={18} variant="Bulk" />
                    {doc.title}
                  </Box>
                  {on && (
                    <Box component="ol" aria-label={`Bagian ${doc.title}`} sx={{ listStyle: 'none', m: 0, mt: 0.25, mb: 1, ml: 2.5, pl: 0, borderLeft: 1, borderColor: 'divider' }}>
                      {doc.sections.map((s, i) => {
                        const reading = active === s.id;
                        return (
                          <li key={s.id}>
                            <Box
                              component="a"
                              href={`#${s.id}`}
                              onClick={onNavigate}
                              aria-current={reading ? 'location' : undefined}
                              sx={{
                                ...rowSx(reading),
                                alignItems: 'baseline',
                                gap: 1,
                                ml: '-1px',
                                py: 0.75,
                                pl: 1.5,
                                borderRadius: 0,
                                borderLeft: 2,
                                borderColor: reading ? 'primary.main' : 'transparent',
                                fontSize: '0.8125rem',
                                color: reading ? 'primary.main' : 'text.secondary'
                              }}
                            >
                              <Box component="span" sx={{ minWidth: 16, fontVariantNumeric: 'tabular-nums' }}>
                                {i + 1}
                              </Box>
                              {s.title}
                            </Box>
                          </li>
                        );
                      })}
                    </Box>
                  )}
                </Fragment>
              );
            })}
          </Fragment>
        ))}

        {/* Di layar lebar tombol ini ada di header. */}
        <Box component={Link} href={APP_DEFAULT_PATH} sx={{ ...rowSx(false), mt: 3, display: { xs: 'flex', sm: 'none' } }}>
          <ArrowLeft size={18} />
          Ke aplikasi
        </Box>
      </Box>
    </>
  );
};

Sidebar.propTypes = {
  headerHeight: PropTypes.number,
  onNavigate: PropTypes.func
};

export default Sidebar;
