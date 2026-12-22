'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert, Autocomplete, Box, Button, Chip, Divider, Grid, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import { Add, Trash } from 'iconsax-react';

import { assetMutation, assetEndpoints, getAssetErrorMessage, useAssetPaymentOptions } from 'api/asset-purchases';
import { openNotification } from 'api/notification';
import Breadcrumbs from 'components/@extended/Breadcrumbs';
import MainCard from 'components/MainCard';
import LoadingScreen from 'components/screens/LoadingScreen';
import ErrorScreen from 'components/screens/ErrorScreen';
import { APP_DEFAULT_PATH } from 'config';
import {
  ALLOCATION_TYPES, CONTRACT_PURPOSES, MASTER_PAYEE_TYPES, NON_CONTRACT_PURPOSES, PAYEE_TYPES, PAYMENT_CHANNELS, date, humanize, money
} from './presentation';

const NO_CONTRACT = 'NONE';
const today = () => new Date().toISOString().slice(0, 10);
const cents = (value) => { const n = Number(String(value ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
const fromCents = (value) => (value / 100).toFixed(2);
const ymd = (value) => String(value || '').slice(0, 10);
let rowKey = 0;
const nextKey = () => { rowKey += 1; return `r${rowKey}`; };

/** Teks petunjuk panel kanan, per bagian form. */
const GUIDE = {
  purchase: {
    title: '1. Pengajuan & kontrak',
    items: [
      ['Pengajuan', 'Pengajuan pembelian aset yang dibayar. Hanya pengajuan yang sudah disetujui yang muncul.'],
      ['Kontrak', 'Pilih kontrak leasing/bank untuk membayar angsuran. Pilih "Tanpa kontrak" untuk DP ke vendor, pelunasan tunai, atau biaya perolehan (notaris, pajak, appraisal).'],
      ['Perusahaan pembayar', 'Otomatis = bisnis pemohon pengajuan. Mata uang selalu Rupiah.']
    ]
  },
  installments: {
    title: '2. Angsuran yang dibayar',
    items: [
      ['Angsuran', 'Pilih satu atau beberapa angsuran yang belum lunas. Angsuran pertama yang belum dibayar dipilih otomatis.'],
      ['Rincian alokasi', 'Terisi sendiri sesuai tabel angsuran: pokok dan bunga dipisah karena dijurnal ke akun berbeda. Pokok mengurangi hutang leasing, bunga dicatat sebagai biaya.'],
      ['Bayar sebagian', 'Ubah nilai "Dibayar" bila hanya membayar sebagian. Nilai tidak boleh melebihi sisa.'],
      ['Denda / biaya', 'Gunakan "Tambah komponen" untuk denda, asuransi, atau administrasi yang ditagih leasing.']
    ]
  },
  nonContract: {
    title: '2. Akun pembayaran',
    items: [
      ['Akun debit', 'Akun di buku mkgapp untuk pembayaran tanpa kontrak. Biarkan "Uang Muka Aset HGU": nilainya ditampung sampai aset dikapitalisasi.'],
      ['Nilai', 'Isi nominal yang dibayar, misalnya DP sesuai PO.']
    ]
  },
  payee: {
    title: '3. Penerima',
    items: [
      ['Jenis penerima', 'Siapa yang menerima uang. Otomatis "Leasing" untuk angsuran dan "Vendor" untuk DP.'],
      ['Penerima', 'Leasing, vendor, dan asuransi dipilih dari Master Pihak Pembiayaan. Notaris, kantor pajak, dan lainnya diketik manual.'],
      ['Rekening tujuan', 'Terisi dari rekening utama penerima di master. Periksa kembali sebelum transfer.']
    ]
  },
  payment: {
    title: '4. Pembayaran',
    items: [
      ['Tujuan', 'Jenis pembayaran. Menentukan jurnal di akuntansi.'],
      ['Kanal', 'Cara bayar. Pilih "Tunai" bila uang keluar dari kas; pilihan rekening berganti menjadi kas.'],
      ['Rekening sumber', 'Rekening bank/kas perusahaan yang dipotong. Saldo rekening ini berkurang saat instruksi dieksekusi.'],
      ['Jatuh tempo', 'Batas waktu bayar; untuk angsuran otomatis dari tabel angsuran. Dipakai untuk antrean kasir dan pengingat.'],
      ['Catatan', 'Keterangan bebas, ikut tercetak di bukti pembayaran.']
    ]
  }
};

function Section({ id, title, subtitle, active, onFocus, children }) {
  return <Paper variant="outlined" onFocusCapture={() => onFocus(id)} onMouseDown={() => onFocus(id)}
    sx={{ p: 2.5, borderColor: active ? 'primary.main' : 'divider', transition: 'border-color .15s' }}>
    <Typography variant="h5">{title}</Typography>
    {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
    <Divider sx={{ my: 2 }} />
    {children}
  </Paper>;
}

function GuidePanel({ active, withContract, summary }) {
  const order = ['purchase', withContract ? 'installments' : 'nonContract', 'payee', 'payment'];
  return <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 88 } }}>
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h5">Petunjuk pengisian</Typography>
      <Typography variant="caption" color="text.secondary">Klik salah satu bagian form; penjelasannya disorot di sini.</Typography>
      <Divider sx={{ my: 1.5 }} />
      <Stack spacing={1.25}>
        {order.map((key) => {
          const guide = GUIDE[key];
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
      <Typography variant="h5">Ringkasan & jurnal</Typography>
      <Divider sx={{ my: 1.5 }} />
      <Stack direction="row" justifyContent="space-between"><Typography variant="body2" color="text.secondary">Nilai dibayar</Typography><Typography fontWeight={700}>{money(summary.amount)}</Typography></Stack>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1.5, mb: 0.5 }}>Saat dieksekusi kasir, akuntansi (mkgkeu) mencatat:</Typography>
      <Table size="small" sx={{ '& td': { px: 0.5, fontSize: 12 } }}>
        <TableBody>
          {summary.lines.map((line) => <TableRow key={line.label}><TableCell>{line.side === 'D' ? 'D' : 'K'}</TableCell><TableCell sx={{ pl: line.side === 'K' ? 2 : 0.5 }}>{line.label}</TableCell><TableCell align="right">{money(line.amount)}</TableCell></TableRow>)}
        </TableBody>
      </Table>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1.5 }}>
        Alur setelah disimpan: <b>Draft</b> → Submit → <b>Setujui</b> (user lain, bukan pembuat) → <b>Eksekusi</b> oleh kasir.
      </Typography>
    </Paper>
  </Stack>;
}

/**
 * PRD Pembelian Aset v1.1 — form Tambah Instruksi Pembayaran.
 * Pilihan dari GET /asset-payment-instructions/options; perusahaan pembayar & mata uang diturunkan server dari pengajuan.
 * Angsuran kontrak dipecah otomatis per komponen (pokok, bunga, ...) agar jurnal mkgkeu benar.
 */
export default function AssetPaymentForm({ initialPurchaseId = '', initialContractId = '', initialInstallmentId = '' }) {
  const router = useRouter();
  const [purchaseId, setPurchaseId] = useState(initialPurchaseId ? String(initialPurchaseId) : '');
  const options = useAssetPaymentOptions(purchaseId);
  // Data terakhir tetap ditampilkan selama pilihan pengajuan baru dimuat (tanpa kedip layar loading).
  const lastData = useRef(null);
  if (options.row) lastData.current = options.row;
  const data = options.row || lastData.current || {};
  const [form, setForm] = useState({
    contract_id: '', installment_ids: [], allocations: [], payee_type: '', payee_source_id: '', payee_name_snapshot: '',
    destination_bank_name: '', destination_account_number: '', destination_account_name: '', payment_purpose: '', payment_channel: 'TRANSFER',
    company_wallet_id: '', amount: '', due_date: today(), debit_account_source_id: '', notes: ''
  });
  const [active, setActive] = useState('purchase');
  const [saving, setSaving] = useState(false);
  const notesAuto = useRef(true);
  const initialised = useRef('');

  const purchase = data.purchase && String(data.purchase.id) === purchaseId ? data.purchase : null;
  const contracts = useMemo(() => (purchase ? data.contracts || [] : []), [purchase, data.contracts]);
  const payees = useMemo(() => data.payees || [], [data.payees]);
  const contract = contracts.find((row) => String(row.id) === String(form.contract_id)) || null;
  const withContract = Boolean(contract);
  const installments = useMemo(() => contract?.installments || [], [contract]);
  const payeeOf = (id) => payees.find((row) => String(row.id) === String(id)) || null;

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  /** Pilih penerima dari master → nama & rekening tujuan ikut terisi. */
  const payeeFields = (type, id) => {
    const payee = payeeOf(id);
    return {
      payee_type: type, payee_source_id: id ? String(id) : '', payee_name_snapshot: payee?.name || '',
      destination_bank_name: payee?.bank_name || '', destination_account_number: payee?.account_number || '', destination_account_name: payee?.account_name || ''
    };
  };

  /** Alokasi dari angsuran terpilih: satu baris per komponen yang masih bersisa; jatuh tempo & catatan ikut. */
  const applyInstallments = (ids, contractRow = contract, base = form) => {
    const rows = contractRow?.installments || [];
    const picked = rows.filter((row) => ids.includes(String(row.id)));
    const allocations = ids.flatMap((id) => {
      const item = rows.find((row) => String(row.id) === id);
      return (item?.components || []).map((component) => ({ key: nextKey(), installment_id: id, allocation_type: component.allocation_type, planned_amount: component.amount, max: component.amount, fixedType: true }));
    });
    const due = picked.map((row) => ymd(row.due_date)).sort()[0] || base.due_date;
    const numbers = picked.map((row) => row.installment_number).sort((a, b) => a - b);
    const next = { ...base, contract_id: contractRow ? String(contractRow.id) : base.contract_id, installment_ids: ids, allocations, due_date: due };
    if (notesAuto.current) next.notes = numbers.length ? `Angsuran ke-${numbers.join(', ')} kontrak ${contractRow?.contract_number || ''}`.trim() : '';
    return next;
  };

  const chooseContract = (value, base = form) => {
    if (value === NO_CONTRACT) {
      const vendor = purchase?.vendor;
      notesAuto.current = true;
      setForm({
        ...base, contract_id: NO_CONTRACT, installment_ids: [], allocations: [], amount: '', due_date: today(),
        payment_purpose: contracts.length ? 'OTHER' : 'DOWN_PAYMENT',
        ...(vendor ? payeeFields('VENDOR', vendor.id) : payeeFields('VENDOR', '')),
        debit_account_source_id: data.default_debit_account_id || '',
        notes: contracts.length ? '' : `DP ${purchase?.document_number || ''}`.trim()
      });
      return;
    }
    const row = contracts.find((item) => String(item.id) === String(value));
    if (!row) { setForm({ ...base, contract_id: '', installment_ids: [], allocations: [] }); return; }
    const first = (row.installments || []).find((item) => Number(item.available_amount) > 0);
    notesAuto.current = true;
    const withPayee = { ...base, ...payeeFields('FINANCING_PROVIDER', row.pihak_pembiayaan_id), payment_purpose: 'INSTALLMENT', debit_account_source_id: '' };
    setForm(applyInstallments(first ? [String(first.id)] : [], row, withPayee));
  };

  // Pengajuan dimuat → pilih kontrak awal (dari tombol "Bayar angsuran" / satu-satunya kontrak / tanpa kontrak).
  useEffect(() => {
    if (!purchase || initialised.current === purchaseId) return;
    initialised.current = purchaseId;
    const wallets = data.wallets || [];
    const banks = wallets.filter((row) => row.type === 'bank');
    const base = { ...form, company_wallet_id: banks.length === 1 ? String(banks[0].id) : '' };
    const preset = initialContractId && contracts.find((row) => String(row.id) === String(initialContractId));
    if (preset) {
      const ids = initialInstallmentId && (preset.installments || []).some((row) => String(row.id) === String(initialInstallmentId)) ? [String(initialInstallmentId)] : null;
      if (ids) {
        notesAuto.current = true;
        setForm(applyInstallments(ids, preset, { ...base, ...payeeFields('FINANCING_PROVIDER', preset.pihak_pembiayaan_id), payment_purpose: 'INSTALLMENT', debit_account_source_id: '' }));
      } else chooseContract(String(preset.id), base);
    } else if (contracts.length === 1) chooseContract(String(contracts[0].id), base);
    else if (!contracts.length) chooseContract(NO_CONTRACT, base);
    else setForm({ ...base, contract_id: '', installment_ids: [], allocations: [] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchase, purchaseId]);

  const choosePurchase = (value) => {
    initialised.current = '';
    setPurchaseId(value ? String(value) : '');
    setForm((prev) => ({ ...prev, contract_id: '', installment_ids: [], allocations: [], company_wallet_id: '', amount: '' }));
  };

  const updateAllocation = (key, name, value) => setForm((prev) => ({ ...prev, allocations: prev.allocations.map((row) => (row.key === key ? { ...row, [name]: value } : row)) }));
  const removeAllocation = (key) => setForm((prev) => ({ ...prev, allocations: prev.allocations.filter((row) => row.key !== key) }));
  const addAllocation = () => setForm((prev) => ({ ...prev, allocations: [...prev.allocations, { key: nextKey(), installment_id: prev.installment_ids[0] || '', allocation_type: 'PENALTY', planned_amount: '', max: null, fixedType: false }] }));

  const changeChannel = (value) => setForm((prev) => {
    const wantType = value === 'CASH' ? 'kas' : 'bank';
    const wallet = (data.wallets || []).find((row) => String(row.id) === String(prev.company_wallet_id) && row.type === wantType);
    const candidates = (data.wallets || []).filter((row) => row.type === wantType);
    return { ...prev, payment_channel: value, company_wallet_id: wallet ? prev.company_wallet_id : (candidates.length === 1 ? String(candidates[0].id) : '') };
  });

  const changePayeeType = (value) => setForm((prev) => (MASTER_PAYEE_TYPES.includes(value)
    ? { ...prev, ...payeeFields(value, MASTER_PAYEE_TYPES.includes(prev.payee_type) ? prev.payee_source_id : '') }
    : { ...prev, payee_type: value, payee_source_id: 'MANUAL', payee_name_snapshot: '', destination_bank_name: '', destination_account_number: '', destination_account_name: '' }));

  // ---- turunan & validasi ----
  const allocationTotal = form.allocations.reduce((sum, row) => sum + cents(row.planned_amount), 0);
  const amountCents = withContract ? allocationTotal : cents(form.amount);
  const walletType = form.payment_channel === 'CASH' ? 'kas' : 'bank';
  const wallets = (data.wallets || []).filter((row) => row.type === walletType);
  const wallet = wallets.find((row) => String(row.id) === String(form.company_wallet_id)) || null;
  const debitAccount = (data.debit_accounts || []).find((row) => String(row.id) === String(form.debit_account_source_id)) || null;
  const masterPayee = MASTER_PAYEE_TYPES.includes(form.payee_type);

  const issues = [];
  if (!purchase) issues.push('Pilih pengajuan.');
  else if (!form.contract_id) issues.push('Pilih kontrak, atau "Tanpa kontrak".');
  if (withContract) {
    if (!form.allocations.length) issues.push('Pilih minimal satu angsuran.');
    form.allocations.forEach((row) => {
      const item = installments.find((i) => String(i.id) === String(row.installment_id));
      const label = `#${item?.installment_number ?? '?'} ${humanize(row.allocation_type)}`;
      if (!row.installment_id) issues.push('Baris alokasi belum memilih angsuran.');
      if (cents(row.planned_amount) <= 0) issues.push(`Nilai ${label} harus lebih dari nol.`);
      if (row.max !== null && cents(row.planned_amount) > cents(row.max)) issues.push(`Nilai ${label} melebihi sisa ${money(row.max)}.`);
    });
  } else if (form.contract_id === NO_CONTRACT && !form.debit_account_source_id) issues.push('Pilih akun debit.');
  if (purchase && form.contract_id) {
    if (amountCents <= 0) issues.push('Nilai pembayaran harus lebih dari nol.');
    if (!form.payee_type) issues.push('Pilih jenis penerima.');
    if (masterPayee && !form.payee_source_id) issues.push('Pilih penerima.');
    if (!form.payee_name_snapshot.trim()) issues.push('Isi nama penerima.');
    if (!form.payment_purpose) issues.push('Pilih tujuan pembayaran.');
    if (!form.company_wallet_id) issues.push(`Pilih rekening ${walletType === 'kas' ? 'kas' : 'bank'} sumber.`);
    if (!form.due_date) issues.push('Isi tanggal jatuh tempo.');
  }
  const uniqueIssues = [...new Set(issues)];

  const summary = useMemo(() => {
    const amount = amountCents / 100;
    const credit = { side: 'K', label: wallet ? `${walletType === 'kas' ? 'Kas' : 'Bank'} — ${wallet.name || wallet.label}` : 'Kas / bank (rekening sumber)', amount };
    if (!withContract) return { amount, lines: [{ side: 'D', label: 'Uang muka aset (penampung, sampai kapitalisasi)', amount }, credit] };
    const byType = form.allocations.reduce((acc, row) => {
      const label = row.allocation_type === 'PRINCIPAL' ? 'Hutang pembiayaan (pokok)' : row.allocation_type === 'INTEREST' ? 'Beban bunga pembiayaan' : 'Beban biaya pembiayaan (denda/asuransi/admin)';
      acc[label] = (acc[label] || 0) + cents(row.planned_amount) / 100;
      return acc;
    }, {});
    return { amount, lines: [...Object.entries(byType).map(([label, value]) => ({ side: 'D', label, amount: value })), credit] };
  }, [amountCents, wallet, walletType, withContract, form.allocations]);

  const submit = async () => {
    setSaving(true);
    try {
      const payload = {
        purchase_id: Number(purchase.id),
        contract_id: withContract ? Number(contract.id) : null,
        payee_type: form.payee_type,
        payee_source_id: String(form.payee_source_id || 'MANUAL'),
        payee_name_snapshot: form.payee_name_snapshot.trim(),
        destination_bank_name: form.destination_bank_name.trim() || null,
        destination_account_number: form.destination_account_number.trim() || null,
        destination_account_name: form.destination_account_name.trim() || null,
        payment_purpose: form.payment_purpose,
        payment_channel: form.payment_channel,
        amount: fromCents(amountCents),
        due_date: form.due_date,
        company_wallet_id: Number(form.company_wallet_id),
        debit_account_source_id: withContract ? null : String(form.debit_account_source_id),
        notes: form.notes.trim() || null,
        allocations: withContract ? form.allocations.map((row) => ({ installment_id: Number(row.installment_id), allocation_type: row.allocation_type, planned_amount: fromCents(cents(row.planned_amount)) })) : []
      };
      const result = await assetMutation('post', assetEndpoints.payments, payload);
      const id = result?.rows?.id ?? result?.data?.id;
      openNotification({ open: true, title: 'success', message: 'Instruksi pembayaran dibuat (Draft). Lanjutkan dengan Submit.', alert: { color: 'success' } });
      router.push(id ? `/asset-payment-instructions/${id}` : '/asset-payment-instructions');
    } catch (error) {
      openNotification({ open: true, title: 'error', message: getAssetErrorMessage(error, 'Instruksi pembayaran gagal disimpan'), alert: { color: 'error' } });
    } finally {
      setSaving(false);
    }
  };

  if (options.loading && !lastData.current) return <LoadingScreen fullScreen={false} message="Memuat pilihan form" />;
  if (options.error && !lastData.current) return <ErrorScreen error={options.error} variant="data" showDetails={false} />;

  const purchases = data.purchases || [];
  const selectedPurchase = purchases.find((row) => String(row.id) === purchaseId) || null;
  const purposes = withContract ? CONTRACT_PURPOSES : NON_CONTRACT_PURPOSES;
  const installmentLabel = (row) => `#${row.installment_number} · ${date(row.due_date)} · ${money(row.available_amount)}`;
  const backHref = purchase ? `/asset-purchases/${purchase.id}` : '/asset-payment-instructions';

  return <>
    <Breadcrumbs custom heading="Tambah Instruksi Pembayaran" links={[{ title: 'Home', to: APP_DEFAULT_PATH }, { title: 'Instruksi Pembayaran', to: '/asset-payment-instructions' }, { title: 'Tambah' }]} />
    <MainCard title="Tambah Instruksi Pembayaran">
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={8}>
          <Stack spacing={2}>
            <Section id="purchase" title="1. Pengajuan & kontrak" subtitle="Apa yang dibayar" active={active === 'purchase'} onFocus={setActive}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={7}>
                  <Autocomplete
                    options={purchases}
                    value={selectedPurchase}
                    onChange={(_, value) => choosePurchase(value?.id)}
                    getOptionLabel={(row) => `${row.document_number}${row.purpose ? ` — ${row.purpose}` : ''}`}
                    isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
                    renderOption={(props, row) => <li {...props} key={row.id}><Box><Typography variant="body2" fontWeight={600}>{row.document_number} · {humanize(row.financing_type)}</Typography><Typography variant="caption" color="text.secondary">{row.purpose || '-'} · {row.requesting_business_name || '-'} · {humanize(row.status)}</Typography></Box></li>}
                    renderInput={(params) => <TextField {...params} required label="Pengajuan pembelian aset" helperText={!purchases.length ? 'Belum ada pengajuan yang disetujui' : ' '} />}
                  />
                </Grid>
                <Grid item xs={12} md={5}>
                  <TextField select fullWidth required label="Kontrak pembiayaan" value={form.contract_id} disabled={!purchase} onChange={(e) => chooseContract(e.target.value)}
                    helperText={purchase && !contracts.length ? 'Belum ada kontrak aktif — pembayaran tanpa kontrak' : ' '}>
                    {contracts.map((row) => <MenuItem key={row.id} value={String(row.id)}>{row.contract_number} — {row.provider_name || '-'}</MenuItem>)}
                    <MenuItem value={NO_CONTRACT}>Tanpa kontrak (DP / tunai / biaya perolehan)</MenuItem>
                  </TextField>
                </Grid>
                {purchase && <Grid item xs={12}>
                  <Stack direction="row" gap={1} flexWrap="wrap">
                    <Chip size="small" label={`Pembayar: ${purchase.requesting_business_name || purchase.requesting_business_id}`} />
                    <Chip size="small" label="Mata uang: IDR" />
                    <Chip size="small" label={`Skema: ${humanize(purchase.financing_type)}`} />
                    <Chip size="small" component={Link} href={`/asset-purchases/${purchase.id}`} clickable label="Buka pengajuan" variant="outlined" />
                  </Stack>
                </Grid>}
              </Grid>
            </Section>

            {withContract && <Section id="installments" title="2. Angsuran yang dibayar" subtitle={`Kontrak ${contract.contract_number} · ${contract.provider_name || ''}`} active={active === 'installments'} onFocus={setActive}>
              <Stack spacing={2}>
                <Autocomplete
                  multiple
                  options={installments}
                  value={installments.filter((row) => form.installment_ids.includes(String(row.id)))}
                  onChange={(_, value) => setForm(applyInstallments(value.map((row) => String(row.id))))}
                  getOptionLabel={installmentLabel}
                  getOptionDisabled={(row) => Number(row.available_amount) <= 0}
                  isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
                  renderOption={(props, row) => <li {...props} key={row.id}><Box><Typography variant="body2" fontWeight={600}>Angsuran #{row.installment_number} · jatuh tempo {date(row.due_date)}</Typography><Typography variant="caption" color="text.secondary">Sisa {money(row.available_amount)} · pokok {money(row.principal_amount)} · bunga {money(row.interest_amount)}{row.pending_instructions?.length ? ` · sedang diproses: ${row.pending_instructions.join(', ')}` : ''}</Typography></Box></li>}
                  renderInput={(params) => <TextField {...params} required label="Angsuran" helperText={installments.length ? 'Angsuran yang sedang diproses instruksi lain atau sudah lunas tidak bisa dipilih.' : 'Tidak ada angsuran yang bisa dibayar.'} />}
                />
                {form.allocations.length > 0 && <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small" sx={{ '& th, & td': { whiteSpace: 'nowrap', px: 1 } }}>
                    <TableHead><TableRow><TableCell>Angsuran</TableCell><TableCell>Komponen</TableCell><TableCell align="right">Sisa</TableCell><TableCell align="right" sx={{ minWidth: 170 }}>Dibayar (Rp)</TableCell><TableCell /></TableRow></TableHead>
                    <TableBody>
                      {form.allocations.map((row) => {
                        const item = installments.find((i) => String(i.id) === String(row.installment_id));
                        return <TableRow key={row.key}>
                          <TableCell>{row.fixedType ? `#${item?.installment_number ?? '-'}` : <TextField select size="small" value={row.installment_id} onChange={(e) => updateAllocation(row.key, 'installment_id', e.target.value)}>{installments.filter((i) => form.installment_ids.includes(String(i.id))).map((i) => <MenuItem key={i.id} value={String(i.id)}>#{i.installment_number}</MenuItem>)}</TextField>}</TableCell>
                          <TableCell>{row.fixedType ? humanize(row.allocation_type) : <TextField select size="small" value={row.allocation_type} onChange={(e) => updateAllocation(row.key, 'allocation_type', e.target.value)}>{ALLOCATION_TYPES.filter((t) => !['PRINCIPAL', 'INTEREST'].includes(t)).map((t) => <MenuItem key={t} value={t}>{humanize(t)}</MenuItem>)}</TextField>}</TableCell>
                          <TableCell align="right">{row.max !== null ? money(row.max) : '—'}</TableCell>
                          <TableCell align="right"><TextField size="small" type="number" inputProps={{ min: 0, step: '0.01', style: { textAlign: 'right' } }} value={row.planned_amount} onChange={(e) => updateAllocation(row.key, 'planned_amount', e.target.value)} error={row.max !== null && cents(row.planned_amount) > cents(row.max)} /></TableCell>
                          <TableCell><Tooltip title="Hapus baris"><IconButton size="small" color="error" onClick={() => removeAllocation(row.key)}><Trash size={16} /></IconButton></Tooltip></TableCell>
                        </TableRow>;
                      })}
                      <TableRow><TableCell colSpan={3}><Typography fontWeight={700}>Total</Typography></TableCell><TableCell align="right"><Typography fontWeight={700}>{money(allocationTotal / 100)}</Typography></TableCell><TableCell /></TableRow>
                    </TableBody>
                  </Table>
                </Box>}
                {form.installment_ids.length > 0 && <Box><Button size="small" startIcon={<Add size={16} />} onClick={addAllocation}>Tambah komponen (denda / asuransi / administrasi)</Button></Box>}
              </Stack>
            </Section>}

            {form.contract_id === NO_CONTRACT && <Section id="nonContract" title="2. Akun pembayaran" subtitle="Pembayaran tanpa kontrak" active={active === 'nonContract'} onFocus={setActive}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={7}>
                  <Autocomplete
                    options={data.debit_accounts || []}
                    value={debitAccount}
                    onChange={(_, value) => set('debit_account_source_id', value ? String(value.id) : '')}
                    getOptionLabel={(row) => `${row.kode} — ${row.coa_name}`}
                    isOptionEqualToValue={(a, b) => String(a.id) === String(b.id)}
                    renderInput={(params) => <TextField {...params} required label="Akun debit" helperText={String(form.debit_account_source_id) === String(data.default_debit_account_id) ? 'Bawaan: Uang Muka Aset HGU' : 'Berbeda dari bawaan (Uang Muka Aset HGU)'} />}
                  />
                </Grid>
                <Grid item xs={12} md={5}><TextField fullWidth required type="number" inputProps={{ min: 0, step: '0.01' }} label="Nilai dibayar (Rp)" value={form.amount} onChange={(e) => set('amount', e.target.value)} helperText={purchase?.vendor?.total_amount ? `Harga vendor: ${money(purchase.vendor.total_amount)}` : ' '} /></Grid>
              </Grid>
            </Section>}

            {form.contract_id && <Section id="payee" title="3. Penerima" subtitle="Ke mana uang dikirim" active={active === 'payee'} onFocus={setActive}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <TextField select fullWidth required label="Jenis penerima" value={form.payee_type} onChange={(e) => changePayeeType(e.target.value)}>
                    {PAYEE_TYPES.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={8}>
                  {masterPayee
                    ? <TextField select fullWidth required label="Penerima (Master Pihak Pembiayaan)" value={form.payee_source_id} onChange={(e) => setForm((prev) => ({ ...prev, ...payeeFields(prev.payee_type, e.target.value) }))}
                      helperText={!payees.length ? 'Belum ada data — tambahkan di Master › Pihak Pembiayaan (Leasing)' : ' '}>
                      {payees.map((row) => <MenuItem key={row.id} value={String(row.id)}>{row.name} ({row.code})</MenuItem>)}
                    </TextField>
                    : <TextField fullWidth required label="Nama penerima" value={form.payee_name_snapshot} onChange={(e) => set('payee_name_snapshot', e.target.value)} helperText="Nama notaris / kantor pajak / penerima lain" />}
                </Grid>
                <Grid item xs={12} md={4}><TextField fullWidth label="Bank tujuan" value={form.destination_bank_name} onChange={(e) => set('destination_bank_name', e.target.value)} /></Grid>
                <Grid item xs={12} md={4}><TextField fullWidth label="No. rekening tujuan" value={form.destination_account_number} onChange={(e) => set('destination_account_number', e.target.value)} /></Grid>
                <Grid item xs={12} md={4}><TextField fullWidth label="Atas nama" value={form.destination_account_name} onChange={(e) => set('destination_account_name', e.target.value)} /></Grid>
                {masterPayee && form.payee_source_id && !form.destination_account_number && <Grid item xs={12}><Alert severity="info">Penerima belum punya rekening utama di master. Isi manual, atau lengkapi di Master › Pihak Pembiayaan.</Alert></Grid>}
              </Grid>
            </Section>}

            {form.contract_id && <Section id="payment" title="4. Pembayaran" subtitle="Bagaimana & kapan dibayar" active={active === 'payment'} onFocus={setActive}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <TextField select fullWidth required label="Tujuan pembayaran" value={purposes.includes(form.payment_purpose) ? form.payment_purpose : ''} onChange={(e) => set('payment_purpose', e.target.value)}>
                    {purposes.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField select fullWidth required label="Kanal" value={form.payment_channel} onChange={(e) => changeChannel(e.target.value)}>
                    {PAYMENT_CHANNELS.map((value) => <MenuItem key={value} value={value}>{humanize(value)}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={4}><TextField fullWidth required type="date" label="Jatuh tempo" InputLabelProps={{ shrink: true }} value={form.due_date} onChange={(e) => set('due_date', e.target.value)} helperText={withContract ? 'Dari tabel angsuran' : ' '} /></Grid>
                <Grid item xs={12} md={8}>
                  <TextField select fullWidth required label={walletType === 'kas' ? 'Kas sumber' : 'Rekening bank sumber'} value={wallet ? String(wallet.id) : ''} onChange={(e) => set('company_wallet_id', e.target.value)}
                    helperText={!wallets.length ? `Bisnis pemohon belum punya ${walletType === 'kas' ? 'kas' : 'rekening bank'} aktif` : `Milik ${purchase?.requesting_business_name || 'bisnis pemohon'}`}>
                    {wallets.map((row) => <MenuItem key={`${row.type}-${row.id}`} value={String(row.id)}>{row.label || row.name}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={4}><TextField fullWidth label="Nilai (Rp)" value={money(amountCents / 100)} InputProps={{ readOnly: true }} helperText={withContract ? 'Total alokasi angsuran' : 'Dari bagian 2'} /></Grid>
                <Grid item xs={12}><TextField fullWidth multiline minRows={2} label="Catatan" value={form.notes} onChange={(e) => { notesAuto.current = false; set('notes', e.target.value); }} /></Grid>
              </Grid>
            </Section>}

            {purchase && form.contract_id && uniqueIssues.length > 0 && <Alert severity="warning"><Typography variant="subtitle2">Belum bisa disimpan:</Typography><Box component="ul" sx={{ m: 0, pl: 2.5 }}>{uniqueIssues.map((text) => <li key={text}><Typography variant="body2">{text}</Typography></li>)}</Box></Alert>}

            <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="flex-end" spacing={1}>
              <Button component={Link} href={backHref} disabled={saving}>Batal</Button>
              <Button variant="contained" disabled={saving || uniqueIssues.length > 0} onClick={submit}>{saving ? 'Menyimpan...' : 'Simpan instruksi (Draft)'}</Button>
            </Stack>
          </Stack>
        </Grid>
        <Grid item xs={12} lg={4}>
          <GuidePanel active={active} withContract={withContract} summary={summary} />
        </Grid>
      </Grid>
    </MainCard>
  </>;
}
