'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert, Autocomplete, Box, Button, Card, CardActionArea, CardContent, Divider, Grid, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow,
  TextField, ToggleButton, ToggleButtonGroup, Typography
} from '@mui/material';

import { assetEndpoints, assetMutation, getAssetErrorMessage, useAssetDetail } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import { date, humanize, money } from './presentation';

const today = () => new Date().toISOString().slice(0, 10);
const ymd = (value) => String(value || '').slice(0, 10);
const cents = (value) => { const n = Number(String(value ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
const toMoney = (value) => (cents(value) / 100).toFixed(2);

/** Nomor giro berikutnya: angka di akhir dinaikkan, nol di depan dipertahankan (BG 001234 → BG 001235). */
export const nextGiroNumber = (first, offset) => {
  const text = String(first || '').trim();
  if (!text || !offset) return text;
  const match = text.match(/^(.*?)(\d+)(\D*)$/);
  if (!match) return `${text}-${offset + 1}`;
  const next = (BigInt(match[2]) + BigInt(offset)).toString().padStart(match[2].length, '0');
  return `${match[1]}${next}${match[3]}`;
};

const PURPOSES = [
  { key: 'PAYMENT', title: 'Giro pembayaran', text: 'Membayar instruksi pembayaran berkanal Giro (mis. angsuran atau DP). Uang keluar saat giro dicairkan.' },
  { key: 'COLLATERAL', title: 'Giro jaminan', text: 'Diserahkan ke leasing sebagai jaminan kontrak. Tidak mengurangi hutang; dikembalikan saat kontrak lunas.' }
];

const GUIDE = {
  purpose: { title: '1. Jenis giro', items: [['Giro pembayaran', 'Untuk instruksi pembayaran yang kanalnya Giro dan sudah disetujui. Data penerima, rekening, dan nominal disalin dari instruksi.'], ['Giro jaminan', 'Untuk jaminan kontrak leasing. Bisa satu giro, atau beberapa giro per angsuran bila leasing memintanya — maksimal 20 giro jaminan per pembiayaan.']] },
  source: { title: '2. Sumber', items: [['Instruksi pembayaran', 'Hanya instruksi kanal Giro yang Disetujui dan belum punya giro aktif. Giro yang ditolak bank (bounce) bisa diganti giro baru.'], ['Kontrak', 'Kontrak leasing yang dijamin; penerima otomatis = leasing kontrak.'], ['Rekening bank', 'Rekening giro perusahaan (buku cek/BG diterbitkan dari rekening ini).']] },
  giro: { title: '3. Data giro', items: [['Nomor giro', 'Nomor yang tercetak pada lembar bilyet giro. Tidak boleh sama untuk rekening yang sama.'], ['Tanggal terbit', 'Tanggal giro ditulis/ditandatangani.'], ['Tanggal efektif', 'Tanggal paling awal giro boleh dicairkan (giro mundur). Untuk pembayaran otomatis = jatuh tempo instruksi; per angsuran = jatuh tempo tiap angsuran.'], ['Per angsuran', 'Pilih angsuran yang dijamin (tidak harus semua). Maksimal 20 giro jaminan aktif per pembiayaan. Isi nomor giro pertama; nomor berikutnya bertambah otomatis dan tetap bisa diubah per baris.']] }
};

function GuidePanel({ active, purpose }) {
  return <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h5">Petunjuk pengisian</Typography>
      <Typography variant="caption" color="text.secondary">Klik salah satu bagian form; penjelasannya disorot di sini.</Typography>
      <Divider sx={{ my: 1.5 }} />
      <Stack spacing={1.25}>
        {Object.entries(GUIDE).map(([key, guide]) => {
          const current = key === active;
          return <Box key={key} sx={{ p: 1.25, borderRadius: 1, border: '1px solid', borderColor: current ? 'primary.main' : 'divider', bgcolor: current ? 'primary.lighter' : 'transparent' }}>
            <Typography variant="subtitle2" color={current ? 'primary.main' : 'text.primary'}>{guide.title}</Typography>
            {current
              ? <Stack spacing={0.75} sx={{ mt: 0.75 }}>{guide.items.map(([label, text]) => <Box key={label}><Typography variant="caption" fontWeight={700} component="div">{label}</Typography><Typography variant="caption" color="text.secondary" component="div">{text}</Typography></Box>)}</Stack>
              : <Typography variant="caption" color="text.secondary" component="div">{guide.items.map(([label]) => label).join(' · ')}</Typography>}
          </Box>;
        })}
      </Stack>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h5">Siklus giro</Typography>
      <Divider sx={{ my: 1.5 }} />
      <Typography variant="caption" color="text.secondary" component="div">
        <b>Draft</b> → Setujui (user lain) → <b>Terbitkan</b> → Serahkan ke penerima → {purpose === 'COLLATERAL' ? <>Ditahan sebagai jaminan → <b>Dikembalikan</b> saat kontrak lunas (atau dieksekusi leasing bila gagal bayar).</> : <>Present → <b>Cair</b>.</>}
      </Typography>
      {purpose !== 'COLLATERAL' && <Alert severity="info" sx={{ mt: 1.5 }}>Uang baru keluar saat giro <b>Cair</b>: saldo bank berkurang, instruksi pembayaran otomatis dieksekusi, angsuran terbayar, dan jurnal dikirim ke akuntansi.</Alert>}
    </Paper>
  </Stack>;
}

function Section({ id, title, active, onFocus, children }) {
  return <Paper variant="outlined" onFocusCapture={() => onFocus(id)} onMouseDown={() => onFocus(id)} sx={{ p: 2.5, borderColor: active ? 'primary.main' : 'divider' }}>
    <Typography variant="h5">{title}</Typography>
    <Divider sx={{ my: 2 }} />
    {children}
  </Paper>;
}

function Info({ label, value }) {
  return <Grid item xs={6} md={4}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontWeight={650} sx={{ wordBreak: 'break-word' }}>{value || '-'}</Typography></Grid>;
}

/**
 * PRD Pembelian Aset v1.1 — form Tambah Giro.
 * Giro pembayaran: pilih instruksi (Disetujui, kanal Giro) → semua data disalin server; user isi nomor & tanggal.
 * Giro jaminan: pilih kontrak + rekening bank → satu giro atau per angsuran (POST /asset-giros/batch).
 */
export default function AssetGiroForm({ initialInstructionId = '', initialContractId = '' }) {
  const router = useRouter();
  const options = useAssetDetail(`${assetEndpoints.giros}/options`);
  const data = options.row || {};
  const [purpose, setPurpose] = useState(initialContractId ? 'COLLATERAL' : 'PAYMENT');
  const [active, setActive] = useState('purpose');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ instruction_id: initialInstructionId ? String(initialInstructionId) : '', contract_id: initialContractId ? String(initialContractId) : '', company_bank_id: '', giro_number: '', issue_date: today(), effective_date: '', amount: '' });
  const [mode, setMode] = useState('single');
  const [selectedInstallments, setSelectedInstallments] = useState([]);
  const [overrides, setOverrides] = useState({});
  const initialised = useRef(false);

  const instructions = useMemo(() => data.instructions || [], [data.instructions]);
  const contracts = useMemo(() => data.contracts || [], [data.contracts]);
  const instruction = instructions.find((row) => String(row.id) === form.instruction_id) || null;
  const contract = contracts.find((row) => String(row.id) === form.contract_id) || null;
  const banks = contract ? (data.wallets || {})[String(contract.paying_business_id)] || [] : [];
  const installments = useMemo(() => contract?.installments || [], [contract]);
  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const maxGiros = Number(data.max_collateral_giros || 20);
  const usedGiros = Number(contract?.collateral_giro_count || 0);
  const remainingGiros = Math.max(0, maxGiros - usedGiros);

  // Prefill dari tombol "Terbitkan giro" (instruksi) / "Giro jaminan" (kontrak).
  useEffect(() => {
    if (initialised.current || !options.row) return;
    initialised.current = true;
    if (instruction) setForm((prev) => ({ ...prev, effective_date: ymd(instruction.due_date) }));
    if (contract) chooseContract(String(contract.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.row]);

  const chooseInstruction = (row) => setForm((prev) => ({ ...prev, instruction_id: row ? String(row.id) : '', effective_date: row ? ymd(row.due_date) : '' }));
  function chooseContract(value) {
    const row = contracts.find((item) => String(item.id) === String(value));
    const list = row ? (data.wallets || {})[String(row.paying_business_id)] || [] : [];
    setForm((prev) => ({ ...prev, contract_id: row ? String(row.id) : '', company_bank_id: list.length === 1 ? String(list[0].id) : '' }));
    // Tidak semua angsuran perlu giro jaminan: user memilih sendiri (maks. sisa kuota per kontrak).
    setSelectedInstallments([]);
    setOverrides({});
  }

  const batchRows = useMemo(() => installments
    .filter((item) => selectedInstallments.includes(String(item.id)))
    .map((item, index) => {
      const own = overrides[item.id] || {};
      return {
        installment_id: String(item.id), installment_number: item.installment_number,
        giro_number: own.giro_number ?? nextGiroNumber(form.giro_number, index),
        effective_date: own.effective_date ?? ymd(item.due_date),
        amount: own.amount ?? String(Number(item.total_due))
      };
    }), [installments, selectedInstallments, overrides, form.giro_number]);
  const editRow = (id, name, value) => setOverrides((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), [name]: value } }));

  // ---- validasi ----
  const issues = [];
  if (purpose === 'PAYMENT') {
    if (!instruction) issues.push('Pilih instruksi pembayaran.');
    if (!form.giro_number.trim()) issues.push('Isi nomor giro.');
    if (!form.effective_date) issues.push('Isi tanggal efektif.');
    else if (form.effective_date < form.issue_date) issues.push('Tanggal efektif tidak boleh sebelum tanggal terbit.');
  } else {
    if (!contract) issues.push('Pilih kontrak.');
    else if (!remainingGiros) issues.push(`Kontrak ini sudah memiliki ${usedGiros} giro jaminan aktif (batas ${maxGiros}).`);
    else if (mode === 'installments' && batchRows.length > remainingGiros) issues.push(`Maksimal ${remainingGiros} giro lagi untuk kontrak ini (batas ${maxGiros} per pembiayaan).`);
    if (!form.company_bank_id) issues.push('Pilih rekening bank sumber.');
    if (mode === 'single') {
      if (!form.giro_number.trim()) issues.push('Isi nomor giro.');
      if (cents(form.amount) <= 0) issues.push('Isi nominal giro.');
      if (!form.effective_date) issues.push('Isi tanggal efektif.');
      else if (form.effective_date < form.issue_date) issues.push('Tanggal efektif tidak boleh sebelum tanggal terbit.');
    } else {
      if (!batchRows.length) issues.push('Pilih minimal satu angsuran.');
      if (!form.giro_number.trim()) issues.push('Isi nomor giro pertama.');
      const numbers = batchRows.map((row) => row.giro_number.trim());
      if (numbers.some((n, i) => n && numbers.indexOf(n) !== i)) issues.push('Ada nomor giro yang sama di daftar.');
      batchRows.forEach((row) => {
        if (!row.giro_number.trim()) issues.push(`Nomor giro angsuran #${row.installment_number} kosong.`);
        if (cents(row.amount) <= 0) issues.push(`Nominal angsuran #${row.installment_number} harus lebih dari nol.`);
        if (!row.effective_date || row.effective_date < form.issue_date) issues.push(`Tanggal efektif angsuran #${row.installment_number} tidak boleh sebelum tanggal terbit.`);
      });
    }
  }
  if (!form.issue_date) issues.push('Isi tanggal terbit.');
  const uniqueIssues = [...new Set(issues)];
  const batchTotal = batchRows.reduce((sum, row) => sum + cents(row.amount), 0) / 100;

  const submit = async () => {
    setSaving(true);
    try {
      if (purpose === 'PAYMENT') {
        const result = await assetMutation('post', assetEndpoints.giros, { purpose: 'PAYMENT', instruction_id: Number(instruction.id), giro_number: form.giro_number.trim(), issue_date: form.issue_date, effective_date: form.effective_date });
        const id = result?.rows?.id;
        openNotification({ open: true, title: 'success', message: 'Giro pembayaran dibuat (Draft).', alert: { color: 'success' } });
        router.push(id ? `/asset-giros/${id}` : '/asset-giros');
      } else if (mode === 'single') {
        const result = await assetMutation('post', assetEndpoints.giros, { purpose: 'COLLATERAL', contract_id: Number(contract.id), company_bank_id: Number(form.company_bank_id), giro_number: form.giro_number.trim(), face_amount: toMoney(form.amount), issue_date: form.issue_date, effective_date: form.effective_date });
        const id = result?.rows?.id;
        openNotification({ open: true, title: 'success', message: 'Giro jaminan dibuat (Draft).', alert: { color: 'success' } });
        router.push(id ? `/asset-giros/${id}` : '/asset-giros');
      } else {
        const rows = batchRows.map((row) => ({ purpose: 'COLLATERAL', contract_id: Number(contract.id), company_bank_id: Number(form.company_bank_id), giro_number: row.giro_number.trim(), face_amount: toMoney(row.amount), issue_date: form.issue_date, effective_date: row.effective_date }));
        await assetMutation('post', `${assetEndpoints.giros}/batch`, { rows });
        openNotification({ open: true, title: 'success', message: `${rows.length} giro jaminan dibuat (Draft).`, alert: { color: 'success' } });
        router.push('/asset-giros');
      }
    } catch (error) {
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Giro gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  if (options.loading && !options.row) return <LoadingScreen fullScreen={false} message="Memuat pilihan giro" />;
  if (options.error && !options.row) return <ErrorScreen error={options.error} variant="data" showDetails={false} />;

  const dates = (single) => <>
    <Grid item xs={6} md={single ? 3 : 4}><TextField fullWidth required type="date" label="Tanggal terbit" InputLabelProps={{ shrink: true }} value={form.issue_date} onChange={(e) => set('issue_date', e.target.value)} /></Grid>
    {single && <Grid item xs={6} md={3}><TextField fullWidth required type="date" label="Tanggal efektif" InputLabelProps={{ shrink: true }} value={form.effective_date} onChange={(e) => set('effective_date', e.target.value)} helperText="Boleh dicairkan mulai" /></Grid>}
  </>;

  return <>
    <Breadcrumbs custom heading="Tambah Giro" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Giro Aset', to: '/asset-giros' }, { title: 'Tambah' }]} />
    <MainCard title="Tambah Giro">
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Stack spacing={2}>
            <Section id="purpose" title="1. Jenis giro" active={active === 'purpose'} onFocus={setActive}>
              <Grid container spacing={1.5}>
                {PURPOSES.map((item) => <Grid item xs={12} sm={6} key={item.key}>
                  <Card variant="outlined" sx={{ height: '100%', borderColor: purpose === item.key ? 'primary.main' : 'divider', bgcolor: purpose === item.key ? 'primary.lighter' : 'transparent' }}>
                    <CardActionArea sx={{ height: '100%' }} onClick={() => setPurpose(item.key)}>
                      <CardContent><Typography variant="h6" color={purpose === item.key ? 'primary.main' : 'text.primary'}>{item.title}</Typography><Typography variant="body2" color="text.secondary">{item.text}</Typography></CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>)}
              </Grid>
            </Section>

            {purpose === 'PAYMENT' && <>
              <Section id="source" title="2. Instruksi pembayaran" active={active === 'source'} onFocus={setActive}>
                <Stack spacing={2}>
                  <Autocomplete
                    options={instructions}
                    value={instruction}
                    onChange={(_, value) => chooseInstruction(value)}
                    getOptionLabel={(row) => `${row.instruction_number} · ${row.payee_name_snapshot} · ${money(row.amount)}`}
                    isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
                    renderOption={(props, row) => <li {...props} key={row.id}><Box><Typography variant="body2" fontWeight={600}>{row.instruction_number} · {money(row.amount)}</Typography><Typography variant="caption" color="text.secondary">{row.purchase_number}{row.contract_number ? ` · kontrak ${row.contract_number}` : ''} · {row.payee_name_snapshot} · jatuh tempo {date(row.due_date)}</Typography></Box></li>}
                    renderInput={(params) => <TextField {...params} required label="Instruksi pembayaran (kanal Giro, disetujui)" helperText={!instructions.length ? 'Belum ada instruksi kanal Giro yang disetujui dan belum bergiro.' : ' '} />}
                  />
                  {instruction && <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
                    <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 1 }}>Disalin dari instruksi — tidak perlu diisi:</Typography>
                    <Grid container spacing={1.5}>
                      <Info label="Pengajuan" value={instruction.purchase_number} />
                      <Info label="Kontrak" value={instruction.contract_number || 'Tanpa kontrak'} />
                      <Info label="Penerima" value={instruction.payee_name_snapshot} />
                      <Info label="Rekening bank sumber" value={instruction.bank_name ? `${instruction.bank_name}${instruction.bank_account ? ` (${instruction.bank_account})` : ''}` : '-'} />
                      <Info label="Nominal" value={money(instruction.amount)} />
                      <Info label="Tujuan" value={humanize(instruction.payment_purpose)} />
                    </Grid>
                  </Paper>}
                </Stack>
              </Section>
              <Section id="giro" title="3. Data giro" active={active === 'giro'} onFocus={setActive}>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}><TextField fullWidth required label="Nomor giro" value={form.giro_number} onChange={(e) => set('giro_number', e.target.value)} placeholder="mis. BG 123401" /></Grid>
                  {dates(true)}
                </Grid>
              </Section>
            </>}

            {purpose === 'COLLATERAL' && <>
              <Section id="source" title="2. Kontrak & rekening" active={active === 'source'} onFocus={setActive}>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={7}>
                    <TextField select fullWidth required label="Kontrak pembiayaan" value={form.contract_id} onChange={(e) => chooseContract(e.target.value)} helperText={!contracts.length ? 'Belum ada kontrak berjalan' : ' '}>
                      {contracts.map((row) => <MenuItem key={row.id} value={String(row.id)}>{row.contract_number} — {row.provider_name || '-'} ({row.purchase_number})</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} md={5}>
                    <TextField select fullWidth required label="Rekening bank sumber" value={form.company_bank_id} disabled={!contract} onChange={(e) => set('company_bank_id', e.target.value)} helperText={contract && !banks.length ? 'Bisnis belum punya rekening bank aktif' : ' '}>
                      {banks.map((row) => <MenuItem key={row.id} value={String(row.id)}>{row.label || row.name}</MenuItem>)}
                    </TextField>
                  </Grid>
                  {contract && <Grid item xs={12}><Typography variant="body2" color="text.secondary">Penerima: <b>{contract.provider_name}</b> · Perusahaan: {contract.business_name || '-'} · Giro jaminan aktif: <b>{usedGiros}/{maxGiros}</b> (sisa {remainingGiros})</Typography></Grid>}
                </Grid>
              </Section>
              {contract && <Section id="giro" title="3. Data giro" active={active === 'giro'} onFocus={setActive}>
                <Stack spacing={2}>
                  <ToggleButtonGroup exclusive size="small" color="primary" value={mode} onChange={(_, value) => value && setMode(value)}>
                    <ToggleButton value="single">Satu giro</ToggleButton>
                    <ToggleButton value="installments" disabled={!installments.length}>Per angsuran</ToggleButton>
                  </ToggleButtonGroup>
                  {mode === 'single' ? <Grid container spacing={2}>
                    <Grid item xs={12} md={6}><TextField fullWidth required label="Nomor giro" value={form.giro_number} onChange={(e) => set('giro_number', e.target.value)} placeholder="mis. BG 123401" /></Grid>
                    <Grid item xs={12} md={6}><TextField fullWidth required type="number" inputProps={{ min: 0, step: '0.01' }} label="Nominal (Rp)" value={form.amount} onChange={(e) => set('amount', e.target.value)} /></Grid>
                    {dates(true)}
                  </Grid> : <>
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={4}><TextField fullWidth required label="Nomor giro pertama" value={form.giro_number} onChange={(e) => { set('giro_number', e.target.value); setOverrides((prev) => Object.fromEntries(Object.entries(prev).map(([k, v]) => [k, { ...v, giro_number: undefined }]))); }} placeholder="mis. BG 123401" helperText="Berikutnya +1 otomatis" /></Grid>
                      {dates(false)}
                      <Grid item xs={12} md={4}>
                        <Autocomplete
                          multiple limitTags={3} size="small" disableCloseOnSelect
                          options={installments}
                          value={installments.filter((item) => selectedInstallments.includes(String(item.id)))}
                          onChange={(_, value) => setSelectedInstallments(value.slice(0, remainingGiros).map((item) => String(item.id)))}
                          getOptionDisabled={(item) => !selectedInstallments.includes(String(item.id)) && selectedInstallments.length >= remainingGiros}
                          getOptionLabel={(item) => `#${item.installment_number}`}
                          isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
                          renderInput={(params) => <TextField {...params} label="Angsuran" helperText={`${selectedInstallments.length} dipilih · maks. ${remainingGiros} giro`} />}
                        />
                      </Grid>
                    </Grid>
                    {batchRows.length > 0 && <Box sx={{ overflowX: 'auto', maxHeight: 420 }}>
                      <Table size="small" stickyHeader sx={{ '& th, & td': { whiteSpace: 'nowrap', px: 1 } }}>
                        <TableHead><TableRow><TableCell>Angsuran</TableCell><TableCell>Nomor giro</TableCell><TableCell>Tanggal efektif</TableCell><TableCell align="right">Nominal (Rp)</TableCell></TableRow></TableHead>
                        <TableBody>
                          {batchRows.map((row) => <TableRow key={row.installment_id}>
                            <TableCell>#{row.installment_number}</TableCell>
                            <TableCell><TextField size="small" value={row.giro_number} onChange={(e) => editRow(row.installment_id, 'giro_number', e.target.value)} /></TableCell>
                            <TableCell><TextField size="small" type="date" value={row.effective_date} onChange={(e) => editRow(row.installment_id, 'effective_date', e.target.value)} /></TableCell>
                            <TableCell align="right"><TextField size="small" type="number" inputProps={{ min: 0, step: '0.01', style: { textAlign: 'right' } }} value={row.amount} onChange={(e) => editRow(row.installment_id, 'amount', e.target.value)} /></TableCell>
                          </TableRow>)}
                          <TableRow><TableCell colSpan={3}><Typography fontWeight={700}>{batchRows.length} giro</Typography></TableCell><TableCell align="right"><Typography fontWeight={700}>{money(batchTotal)}</Typography></TableCell></TableRow>
                        </TableBody>
                      </Table>
                    </Box>}
                  </>}
                </Stack>
              </Section>}
            </>}

            {uniqueIssues.length > 0 && <Alert severity="warning"><Typography variant="subtitle2">Belum bisa disimpan:</Typography><Box component="ul" sx={{ m: 0, pl: 2.5 }}>{uniqueIssues.slice(0, 8).map((text) => <li key={text}><Typography variant="body2">{text}</Typography></li>)}</Box></Alert>}
            <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="flex-end" spacing={1}>
              <Button component={Link} href="/asset-giros" disabled={saving}>Batal</Button>
              <Button variant="contained" disabled={saving || uniqueIssues.length > 0} onClick={submit}>
                {saving ? 'Menyimpan...' : purpose === 'COLLATERAL' && mode === 'installments' ? `Simpan ${batchRows.length} giro (Draft)` : 'Simpan giro (Draft)'}
              </Button>
            </Stack>
          </Stack>
        </Grid>
        <Grid item xs={12} lg={4}><GuidePanel active={active} purpose={purpose} /></Grid>
      </Grid>
    </MainCard>
  </>;
}
