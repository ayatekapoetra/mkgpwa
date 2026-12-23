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
  CONTRACT_PURPOSES, NON_CONTRACT_PURPOSES, PAYMENT_CHANNELS, ceilRupiah, date, humanize, money
} from './presentation';

const NO_CONTRACT = 'NONE';
const today = () => new Date().toISOString().slice(0, 10);
const cents = (value) => { const n = Number(String(value ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
const fromCents = (value) => (value / 100).toFixed(2);
const ymd = (value) => String(value || '').slice(0, 10);
/** Pembayaran awal kontrak (di luar jadwal angsuran) — sama dengan AssetPurchasePolicy.UPFRONT_ALLOCATION_TYPES. */
const UPFRONT_TYPES = { DOWN_PAYMENT: 'Uang muka (DP)', ADMINISTRATION: 'Biaya admin & asuransi', OTHER: 'Biaya lain' };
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
      ['Denda', 'Gunakan "Tambah denda" bila leasing menagih denda keterlambatan. Denda tidak mengurangi sisa pokok/bunga; dicatat sebagai beban biaya pembiayaan.'],
      ['Pembayaran awal', 'Bila leasing meminta DP, biaya admin/asuransi, dan angsuran pertama sekaligus: tambahkan baris Uang muka dan Biaya admin & asuransi di instruksi yang sama — satu transfer, satu jurnal. DP masuk Uang Muka Aset (dipindah ke aset saat kapitalisasi); admin & asuransi ke Beban Asuransi, Notaris & Administrasi (51121).']
    ]
  },
  nonContract: {
    title: '2. Akun pembayaran',
    items: [
      ['Akun debit', 'Akun yang didebit di mkgapp & mkgkeu. DP: biarkan "Uang Muka Aset" (ditampung sampai kapitalisasi). Biaya admin, asuransi, notaris: pilih 51121 Beban Asuransi, Notaris & Administrasi.'],
      ['Nilai', 'Isi nominal yang dibayar, misalnya DP sesuai PO.']
    ]
  },
  payee: {
    title: '3. Penerima',
    items: [
      ['Penerima', 'Pilih dari Master Pihak Pembiayaan (leasing, bank, vendor, asuransi). Untuk angsuran otomatis = leasing kontrak; untuk DP = vendor pengajuan. Penerima lain (notaris, kantor pajak) cukup ketik namanya.'],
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
        Alur setelah disimpan: <b>Draft</b> → Submit → <b>Setujui</b> (user lain, bukan pembuat; developer dikecualikan) → <b>Eksekusi</b> oleh kasir.
      </Typography>
    </Paper>
  </Stack>;
}

/**
 * PRD Pembelian Aset v1.1 — form Tambah Instruksi Pembayaran.
 * Pilihan dari GET /asset-payment-instructions/options; perusahaan pembayar & mata uang diturunkan server dari pengajuan.
 * Angsuran kontrak dipecah otomatis per komponen (pokok, bunga, ...) agar jurnal mkgkeu benar.
 * Deploy produksi (urutan mkgkeu → be → nextjs, DDL): be/docs/akunting/fitur-pembelian-aset.md §50.
 */
export default function AssetPaymentForm({ initialPurchaseId = '', initialContractId = '', initialInstallmentId = '', initialUpfront = false }) {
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
  const sgu = contract?.ownership_scheme === 'SGU';
  /** Saran DP = DP kontrak − DP yang sudah dicatat instruksi lain, dibulatkan ke atas ke rupiah penuh. */
  const suggestedDp = (row = contract) => (row ? Math.max(0, ceilRupiah(Number(row.down_payment_amount || 0)) - ceilRupiah(Number(row.down_payment_recorded || 0))) : 0);
  const payeeOf = (id) => payees.find((row) => String(row.id) === String(id)) || null;

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  /** Pilih penerima dari master → nama & rekening tujuan ikut terisi. Jenis penerima (dikirim ke server) diturunkan otomatis. */
  const payeeFields = (type, id) => {
    const payee = payeeOf(id);
    return {
      payee_type: type, payee_source_id: id ? String(id) : '', payee_name_snapshot: payee?.name || '',
      destination_bank_name: payee?.bank_name || '', destination_account_number: payee?.account_number || '', destination_account_name: payee?.account_name || ''
    };
  };
  /** Jenis penerima otomatis: angsuran → leasing; vendor terpilih pengajuan → vendor; master lain → pihak pembiayaan. */
  const payeeTypeOf = (id, contractSelected = Boolean(contract)) => {
    if (contractSelected) return 'FINANCING_PROVIDER';
    if (purchase?.vendor && String(purchase.vendor.id) === String(id)) return 'VENDOR';
    const payee = payeeOf(id);
    return payee?.provider_type === 'INSURANCE' ? 'INSURANCE_PROVIDER' : 'FINANCING_PROVIDER';
  };
  const choosePayee = (value) => setForm((prev) => (value && typeof value === 'object'
    ? { ...prev, ...payeeFields(payeeTypeOf(value.id), value.id) }
    : prev));
  /** Ketik nama di luar master → penerima manual (notaris, kantor pajak, ...); rekening diisi manual. */
  const typePayeeName = (text) => setForm((prev) => {
    const current = payeeOf(prev.payee_source_id);
    if (current && text === `${current.name} (${current.code})`) return prev;
    const wasMaster = Boolean(current);
    return {
      ...prev, payee_type: 'OTHER', payee_source_id: 'MANUAL', payee_name_snapshot: text,
      ...(wasMaster ? { destination_bank_name: '', destination_account_number: '', destination_account_name: '' } : {})
    };
  });

  /** Alokasi dari angsuran terpilih: satu baris per komponen yang masih bersisa; jatuh tempo & catatan ikut. */
  const applyInstallments = (ids, contractRow = contract, base = form) => {
    const rows = contractRow?.installments || [];
    const picked = rows.filter((row) => ids.includes(String(row.id)));
    const allocations = ids.flatMap((id) => {
      const item = rows.find((row) => String(row.id) === id);
      return (item?.components || []).map((component) => ({ key: nextKey(), installment_id: id, allocation_type: component.allocation_type, planned_amount: component.amount, max: component.amount, fixedType: true }));
    }).concat((base.allocations || []).filter((row) => row.upfront)); // baris pembayaran awal tetap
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
    const withPayee = { ...base, ...payeeFields('FINANCING_PROVIDER', row.pihak_pembiayaan_id), payment_purpose: 'INSTALLMENT', debit_account_source_id: '', allocations: [] };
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
    if (preset && initialUpfront) {
      // Tombol "Pembayaran awal" (halaman kontrak): angsuran pertama yang belum dibayar + DP + biaya admin & asuransi.
      const first = (preset.installments || []).find((item) => Number(item.available_amount) > 0);
      const dp = suggestedDp(preset);
      const upfront = [
        ...(dp > 0 ? [{ key: nextKey(), installment_id: '', allocation_type: 'DOWN_PAYMENT', planned_amount: String(dp), max: null, fixedType: false, upfront: true }] : []),
        { key: nextKey(), installment_id: '', allocation_type: 'ADMINISTRATION', planned_amount: '', max: null, fixedType: false, upfront: true }
      ];
      notesAuto.current = false;
      const next = applyInstallments(first ? [String(first.id)] : [], preset, { ...base, ...payeeFields('FINANCING_PROVIDER', preset.pihak_pembiayaan_id), payment_purpose: 'INITIAL_PAYMENT', debit_account_source_id: '', allocations: upfront });
      setForm({ ...next, due_date: ymd(preset.contract_date) || next.due_date, notes: `Pembayaran awal kontrak ${preset.contract_number}: ${dp > 0 ? 'DP, ' : ''}biaya admin & asuransi${first ? `, angsuran ke-${first.installment_number}` : ''}` });
    } else if (preset) {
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
  /** Baris pembayaran awal (tanpa angsuran): DP / biaya admin & asuransi / biaya lain. */
  const addUpfront = (type) => setForm((prev) => ({
    ...prev,
    payment_purpose: prev.payment_purpose === 'INSTALLMENT' ? 'INITIAL_PAYMENT' : prev.payment_purpose,
    allocations: [...prev.allocations, { key: nextKey(), installment_id: '', allocation_type: type, planned_amount: type === 'DOWN_PAYMENT' && suggestedDp() > 0 ? String(suggestedDp()) : '', max: null, fixedType: false, upfront: true }]
  }));

  const changeChannel = (value) => setForm((prev) => {
    const wantType = value === 'CASH' ? 'kas' : 'bank';
    const wallet = (data.wallets || []).find((row) => String(row.id) === String(prev.company_wallet_id) && row.type === wantType);
    const candidates = (data.wallets || []).filter((row) => row.type === wantType);
    return { ...prev, payment_channel: value, company_wallet_id: wallet ? prev.company_wallet_id : (candidates.length === 1 ? String(candidates[0].id) : '') };
  });


  // ---- turunan & validasi ----
  const allocationTotal = form.allocations.reduce((sum, row) => sum + cents(row.planned_amount), 0);
  const amountCents = withContract ? allocationTotal : cents(form.amount);
  const walletType = form.payment_channel === 'CASH' ? 'kas' : 'bank';
  const wallets = (data.wallets || []).filter((row) => row.type === walletType);
  const wallet = wallets.find((row) => String(row.id) === String(form.company_wallet_id)) || null;
  const debitAccount = (data.debit_accounts || []).find((row) => String(row.id) === String(form.debit_account_source_id)) || null;
  const selectedPayee = payeeOf(form.payee_source_id);
  const masterPayee = Boolean(selectedPayee);

  const issues = [];
  if (!purchase) issues.push('Pilih pengajuan.');
  else if (!form.contract_id) issues.push('Pilih kontrak, atau "Tanpa kontrak".');
  if (withContract) {
    if (!form.allocations.length) issues.push('Pilih minimal satu angsuran, atau tambahkan pembayaran awal.');
    form.allocations.forEach((row) => {
      const item = installments.find((i) => String(i.id) === String(row.installment_id));
      const label = row.upfront ? UPFRONT_TYPES[row.allocation_type] : `#${item?.installment_number ?? '?'} ${humanize(row.allocation_type)}`;
      if (!row.upfront && !row.installment_id) issues.push('Baris alokasi belum memilih angsuran.');
      if (cents(row.planned_amount) <= 0) issues.push(`Nilai ${label} harus lebih dari nol.`);
      if (row.max !== null && cents(row.planned_amount) > cents(row.max)) issues.push(`Nilai ${label} melebihi sisa ${money(row.max)}.`);
    });
  } else if (form.contract_id === NO_CONTRACT && !form.debit_account_source_id) issues.push('Pilih akun debit.');
  if (purchase && form.contract_id) {
    if (amountCents <= 0) issues.push('Nilai pembayaran harus lebih dari nol.');
    if (!form.payee_name_snapshot.trim()) issues.push('Pilih penerima, atau ketik nama penerima lain.');
    if (!form.payment_purpose) issues.push('Pilih tujuan pembayaran.');
    if (!form.company_wallet_id) issues.push(`Pilih rekening ${walletType === 'kas' ? 'kas' : 'bank'} sumber.`);
    if (!form.due_date) issues.push('Isi tanggal jatuh tempo.');
  }
  const uniqueIssues = [...new Set(issues)];

  const summary = useMemo(() => {
    const amount = amountCents / 100;
    const credit = { side: 'K', label: wallet ? `${walletType === 'kas' ? 'Kas' : 'Bank'} — ${wallet.name || wallet.label}` : 'Kas / bank (rekening sumber)', amount };
    if (!withContract) {
      const isDefault = !debitAccount || String(debitAccount.id) === String(data.default_debit_account_id);
      return { amount, lines: [{ side: 'D', label: isDefault ? 'Uang muka aset (penampung, sampai kapitalisasi)' : `${debitAccount.kode} — ${debitAccount.coa_name}`, amount }, credit] };
    }
    const byType = form.allocations.reduce((acc, row) => {
      const label = row.allocation_type === 'DOWN_PAYMENT' ? 'Uang muka aset (penampung, sampai kapitalisasi)'
        : ['PRINCIPAL', 'INTEREST'].includes(row.allocation_type) && sgu ? 'Utang Aset SGU (pokok + bunga)'
          : row.allocation_type === 'PRINCIPAL' ? 'Hutang pembiayaan (pokok)' : row.allocation_type === 'INTEREST' ? 'Beban bunga pembiayaan'
            : 'Beban asuransi, notaris & administrasi (admin/asuransi/denda)';
      acc[label] = (acc[label] || 0) + cents(row.planned_amount) / 100;
      return acc;
    }, {});
    return { amount, lines: [...Object.entries(byType).map(([label, value]) => ({ side: 'D', label, amount: value })), credit] };
  }, [amountCents, wallet, walletType, withContract, form.allocations, sgu, debitAccount, data.default_debit_account_id]);

  const submit = async () => {
    setSaving(true);
    try {
      const payload = {
        purchase_id: Number(purchase.id),
        contract_id: withContract ? Number(contract.id) : null,
        payee_type: form.payee_type || (masterPayee ? payeeTypeOf(form.payee_source_id, withContract) : 'OTHER'),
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
        allocations: withContract ? form.allocations.map((row) => ({ installment_id: row.upfront ? null : Number(row.installment_id), allocation_type: row.allocation_type, planned_amount: fromCents(cents(row.planned_amount)) })) : []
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

            {withContract && <Section id="installments" title="2. Angsuran & pembayaran awal" subtitle={`Kontrak ${contract.contract_number} · ${contract.provider_name || ''}`} active={active === 'installments'} onFocus={setActive}>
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
                          <TableCell>{row.upfront ? <Chip size="small" color="info" variant="outlined" label="Pembayaran awal" /> : row.fixedType ? `#${item?.installment_number ?? '-'}` : <TextField select size="small" value={row.installment_id} onChange={(e) => updateAllocation(row.key, 'installment_id', e.target.value)}>{installments.filter((i) => form.installment_ids.includes(String(i.id))).map((i) => <MenuItem key={i.id} value={String(i.id)}>#{i.installment_number}</MenuItem>)}</TextField>}</TableCell>
                          <TableCell>{row.upfront ? UPFRONT_TYPES[row.allocation_type] : humanize(row.allocation_type)}{!row.fixedType && <Typography variant="caption" color="text.secondary" component="div">{row.upfront ? (row.allocation_type === 'DOWN_PAYMENT' ? 'di luar jadwal · ke Uang Muka Aset' : 'di luar jadwal · ke beban 51121') : 'tagihan tambahan'}</Typography>}</TableCell>
                          <TableCell align="right">{row.max !== null ? money(row.max) : '—'}</TableCell>
                          <TableCell align="right"><TextField size="small" type="number" inputProps={{ min: 0, step: '0.01', style: { textAlign: 'right' } }} value={row.planned_amount} onChange={(e) => updateAllocation(row.key, 'planned_amount', e.target.value)} error={row.max !== null && cents(row.planned_amount) > cents(row.max)} /></TableCell>
                          <TableCell><Tooltip title="Hapus baris"><IconButton size="small" color="error" onClick={() => removeAllocation(row.key)}><Trash size={16} /></IconButton></Tooltip></TableCell>
                        </TableRow>;
                      })}
                      <TableRow><TableCell colSpan={3}><Typography fontWeight={700}>Total</Typography></TableCell><TableCell align="right"><Typography fontWeight={700}>{money(allocationTotal / 100)}</Typography></TableCell><TableCell /></TableRow>
                    </TableBody>
                  </Table>
                </Box>}
                <Stack direction="row" gap={1} flexWrap="wrap">
                  {form.installment_ids.length > 0 && <Button size="small" startIcon={<Add size={16} />} onClick={addAllocation}>Tambah denda</Button>}
                  {!form.allocations.some((row) => row.allocation_type === 'DOWN_PAYMENT') && <Button size="small" startIcon={<Add size={16} />} onClick={() => addUpfront('DOWN_PAYMENT')}>Tambah uang muka (DP)</Button>}
                  <Button size="small" startIcon={<Add size={16} />} onClick={() => addUpfront('ADMINISTRATION')}>Tambah biaya admin & asuransi</Button>
                  <Button size="small" startIcon={<Add size={16} />} onClick={() => addUpfront('OTHER')}>Tambah biaya lain</Button>
                </Stack>
                {form.allocations.some((row) => row.upfront) && <Alert severity="info">Pembayaran awal digabung dengan angsuran dalam <b>satu transfer & satu jurnal</b>. DP {contract?.down_payment_amount ? `kontrak ${money(contract.down_payment_amount)}` : ''}{Number(contract?.down_payment_recorded || 0) > 0 ? ` (sudah dicatat ${money(contract.down_payment_recorded)})` : ''}.</Alert>}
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
                <Grid item xs={12}>
                  <Autocomplete
                    freeSolo
                    options={payees}
                    value={selectedPayee || (form.payee_name_snapshot || null)}
                    onChange={(_, value) => (value && typeof value === 'object' ? choosePayee(value) : typePayeeName(value || ''))}
                    onInputChange={(_, text, reason) => { if (reason === 'input') typePayeeName(text); }}
                    getOptionLabel={(row) => (typeof row === 'string' ? row : `${row.name} (${row.code})`)}
                    isOptionEqualToValue={(a, b) => typeof b === 'object' && String(a.id) === String(b.id)}
                    renderOption={(props, row) => <li {...props} key={row.id}><Box sx={{ width: '100%' }}><Stack direction="row" justifyContent="space-between" gap={1}><Typography variant="body2" fontWeight={600}>{row.name}</Typography><Typography variant="caption" color="text.secondary">{row.code}{row.provider_type ? ` · ${humanize(row.provider_type)}` : ''}</Typography></Stack><Typography variant="caption" color="text.secondary">{row.account_number ? `${row.bank_name || ''} ${row.account_number} a.n. ${row.account_name || '-'}` : 'Rekening utama belum diisi'}</Typography></Box></li>}
                    renderInput={(params) => <TextField {...params} required label="Penerima"
                      helperText={withContract ? 'Angsuran & pembayaran awal dibayar ke leasing kontrak' : masterPayee ? `Dari Master Pihak Pembiayaan${form.payee_type === 'VENDOR' ? ' · vendor pengajuan' : ''}` : form.payee_name_snapshot ? 'Penerima di luar master — isi rekening tujuan manual' : 'Pilih dari Master Pihak Pembiayaan, atau ketik nama penerima lain (notaris, kantor pajak)'} />}
                  />
                </Grid>
                <Grid item xs={12} md={4}><TextField fullWidth label="Bank tujuan" value={form.destination_bank_name} onChange={(e) => set('destination_bank_name', e.target.value)} /></Grid>
                <Grid item xs={12} md={4}><TextField fullWidth label="No. rekening tujuan" value={form.destination_account_number} onChange={(e) => set('destination_account_number', e.target.value)} /></Grid>
                <Grid item xs={12} md={4}><TextField fullWidth label="Atas nama" value={form.destination_account_name} onChange={(e) => set('destination_account_name', e.target.value)} /></Grid>
                {masterPayee && !form.destination_account_number && <Grid item xs={12}><Alert severity="info">Penerima belum punya rekening utama di master. Isi manual, atau lengkapi di Master › Pihak Pembiayaan.</Alert></Grid>}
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
                <Grid item xs={12} md={4}><TextField fullWidth label="Nilai (Rp)" value={money(amountCents / 100)} InputProps={{ readOnly: true }} helperText={withContract ? 'Total alokasi (angsuran + pembayaran awal)' : 'Dari bagian 2'} /></Grid>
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
