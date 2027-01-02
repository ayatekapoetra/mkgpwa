import { useEffect, useRef, useState } from 'react';

// NEXT
import { usePathname, useRouter } from 'next/navigation';

// MATERIAL - UI
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// PROJECT IMPORTS
import { docHref } from 'views/dokumentasi/registry';
import { searchDocs } from 'views/dokumentasi/search';

// ASSETS
import { SearchNormal1 } from 'iconsax-react';

// ==============================|| DOKUMENTASI LAYOUT - PENCARIAN ||============================== //

/** Mencari judul bagian, contoh kasus, pesan error, dan tanya jawab di semua panduan. Pintasan: Ctrl/Cmd + K. */
const SearchBox = () => {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef(null);
  const [index, setIndex] = useState(null);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadIndex = () => {
    setFocused(true);
    if (!index) import('views/dokumentasi/search-index').then((m) => setIndex(m.SEARCH_INDEX));
  };

  const go = (item) => {
    if (!item) return;
    if (pathname !== docHref(item.slug)) {
      router.push(docHref(item.slug, item.id));
    } else if (window.location.hash === `#${item.id}`) {
      // Alamatnya tidak berubah, jadi peristiwa hashchange harus dipicu sendiri.
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else if (item.id) {
      window.location.hash = item.id;
    } else {
      window.scrollTo({ top: 0 });
    }
  };

  return (
    <Autocomplete
      value={null}
      onChange={(_, item) => go(item)}
      inputValue={query}
      onInputChange={(_, value) => setQuery(value)}
      onFocus={loadIndex}
      onBlur={() => setFocused(false)}
      open={focused && query.trim().length > 1}
      options={index || []}
      loading={!index}
      loadingText="Memuat…"
      noOptionsText="Tidak ditemukan. Coba kata lain, atau buka Pesan error di panduan terkait."
      filterOptions={(options, { inputValue }) => searchDocs(options, inputValue)}
      getOptionLabel={(item) => item.title}
      autoHighlight
      blurOnSelect
      clearOnBlur
      forcePopupIcon={false}
      sx={{ flex: 1, minWidth: 0, maxWidth: 520, '& .MuiInputBase-input': { fontSize: '0.875rem' } }}
      renderOption={(props, item) => (
        <li {...props} key={docHref(item.slug, item.id)}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" component="div" sx={{ fontWeight: 500, lineHeight: 1.45 }}>
              {item.title}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {item.kind === 'Panduan' ? 'Panduan' : `${item.kind} di ${item.doc}`}
            </Typography>
          </Box>
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          inputRef={inputRef}
          size="small"
          placeholder="Cari panduan atau tempel pesan error"
          inputProps={{ ...params.inputProps, 'aria-label': 'Cari dokumentasi' }}
          InputProps={{
            ...params.InputProps,
            startAdornment: (
              <InputAdornment position="start">
                <SearchNormal1 size={16} />
              </InputAdornment>
            )
          }}
        />
      )}
    />
  );
};

export default SearchBox;
