"use client";

import { useEffect, useMemo, useState } from "react";
import { useWalletBalances, walletSourceKey } from "api/wallet-balance";
import { useRouter } from "next/navigation";
import NextLink from "next/link";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { AddCircle, Bank, Building, CalendarEdit, CardReceive, Eye, Gallery, Receipt2, Trash } from "iconsax-react";

import {
  addOrderPaymentItem,
  createOrderPayment,
  fetchWallets,
  postOrderPayment,
  useOrderPaymentAccess,
} from "api/order-payments";
import { usePurchaseOrderBisnis } from "api/purchase-orders";
import { useMitraBisnis } from "api/mitra-bisnis";
import { openNotification } from "api/notification";
import KeuMappingAlert from "./KeuMappingAlert";
import Breadcrumbs from "components/@extended/Breadcrumbs";
import MainCard from "components/MainCard";
import BtnBack from "components/BtnBack";
import { APP_DEFAULT_PATH } from "config";
import AddItemDialog from "./AddItemDialog";
import OutstandingModal from "./outstanding-modal";
import { canRescheduleDueDate } from "./rescheduleDueDateHelpers";
import RescheduleDueDateModal from "./RescheduleDueDateModal";
import P2pAllocationPanel, { p2pAllocationFields } from "./P2pAllocationPanel";

const money = (v) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(v) || 0);

const formatLongDate = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) {
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const fixed = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      return fixed.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    }
    return String(v);
  }
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const today = () => new Date().toISOString().slice(0, 10);

const attachmentUrl = (attachment) =>
  attachment?.url ||
  attachment?.file_url ||
  attachment?.download_url ||
  attachment?.path ||
  "";

const attachmentName = (attachment, index) =>
  attachment?.name ||
  attachment?.filename ||
  attachment?.original_name ||
  attachment?.file_name ||
  `Berkas ${index + 1}`;

const isImageAttachment = (attachment) => {
  const type = String(attachment?.datatype || attachment?.mime_type || attachment?.type || "").toLowerCase();
  const url = attachmentUrl(attachment).toLowerCase();
  return type.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|heic)(\?|$)/i.test(url);
};

function ProofDropzone({ proof, onSelect, onRemove }) {
  const [dragging, setDragging] = useState(false);

  // Cegah browser membuka/menavigasi ke file ketika di-drop (perilaku default browser).
  useEffect(() => {
    const preventWindowDrop = (event) => event.preventDefault();
    window.addEventListener("dragover", preventWindowDrop);
    window.addEventListener("drop", preventWindowDrop);
    return () => {
      window.removeEventListener("dragover", preventWindowDrop);
      window.removeEventListener("drop", preventWindowDrop);
    };
  }, []);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (file) onSelect?.(file);
    setDragging(false);
  };

  return (
    <Box
      component="label"
      onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => { event.preventDefault(); setDragging(false); }}
      onDrop={(event) => { event.preventDefault(); handleFiles(event.dataTransfer.files); }}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        p: 1.5,
        borderRadius: 2,
        border: "1px dashed",
        borderColor: proof ? "success.main" : dragging ? "primary.main" : "divider",
        bgcolor: proof ? "success.lighter" : dragging ? "primary.lighter" : "secondary.lighter",
        cursor: "pointer",
        transition: "all .2s ease",
        "&:hover": { borderColor: "primary.main", bgcolor: "primary.lighter" },
      }}
    >
      <input
        hidden
        type="file"
        accept="image/*"
        onChange={(event) => { handleFiles(event.target.files); event.target.value = ""; }}
      />

      {proof?.dataUrl ? (
        <Box
          component="img"
          src={proof.dataUrl}
          alt={proof.name || "Bukti pembayaran"}
          sx={{ width: 92, height: 64, objectFit: "cover", borderRadius: 1.5, border: "1px solid", borderColor: "divider", flexShrink: 0 }}
        />
      ) : (
        <Box
          sx={{
            width: 92,
            height: 64,
            borderRadius: 1.5,
            display: "grid",
            placeItems: "center",
            bgcolor: "background.default",
            border: "1px solid",
            borderColor: "divider",
            flexShrink: 0,
          }}
        >
          <Gallery size={24} color={dragging ? "#4680FF" : "#64748b"} />
        </Box>
      )}

      <Stack spacing={0.25} minWidth={0} flex={1}>
        <Typography variant="body2" fontWeight={700}>
          Bukti pembayaran{" "}
          <Typography component="span" variant="caption" color="text.secondary">
            (opsional)
          </Typography>
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap>
          {proof?.name || "Tarik gambar ke sini atau klik untuk memilih · maks. 5 MB"}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1} alignItems="center" flexShrink={0}>
        <Button
          component="span"
          size="small"
          variant={proof ? "outlined" : "contained"}
          startIcon={<Gallery size={15} />}
        >
          {proof ? "Ganti bukti" : "Upload bukti"}
        </Button>
        {proof && (
          <Tooltip title="Hapus bukti">
            <IconButton
              size="small"
              color="error"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onRemove?.();
              }}
            >
              <Trash size={16} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Box>
  );
}

/**
 * Add Pembayaran — multi-faktur, multi-pemasok, satu bisnis_id.
 *
 * ACCOUNTING (Fase B): on post, OPS will send AP_PAYMENT_POSTED with
 * allocations[] each carrying supplier_source_id + legacy_invoice_id.
 * See OrderPaymentService.buildAccountingPaymentPayload in be.
 */
const formatWalletSaldo = (v) =>
  `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Number(v) || 0)}`;

export default function OrderPaymentCreatePage() {
  const router = useRouter();
  const { rows: bisnis = [], loading: loadingBisnis } = usePurchaseOrderBisnis({}, true);

  const [bisnisId, setBisnisId] = useState("");
  const [trxDate, setTrxDate] = useState(today());
  const [walletType, setWalletType] = useState("bank");
  const [walletId, setWalletId] = useState("");
  const [wallets, setWallets] = useState([]);
  const [loadingWallet, setLoadingWallet] = useState(false);

  // allocations: [{ ...faktur fields, amount }]
  const [allocations, setAllocations] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailRow, setDetailRow] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [manualItems, setManualItems] = useState([]);
  const [addItemOpen, setAddItemOpen] = useState(false);
  // APEXT-001: penerima Mitra (invoice eksternal) — faktur MANUAL_EXT satu mitra, rekening mitra.
  const [payeeType, setPayeeType] = useState("pemasok");
  const [partnerId, setPartnerId] = useState("");
  const [partnerRekeningId, setPartnerRekeningId] = useState("");
  // Termasuk mitra internal group (dicatat sebagai hutang mitra biasa) — faktur tetap per mitra & PT.
  const { data: mitraRows = [] } = useMitraBisnis({ with_rekening: "Y" });
  const selectedMitra = mitraRows.find((m) => String(m.id) === String(partnerId)) || null;
  const isMitra = payeeType === "mitra";

  const { permissions } = useOrderPaymentAccess();
  const canReschedule = canRescheduleDueDate(permissions);

  const handleProofFile = (id, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      openNotification({
        open: true,
        title: "Format tidak didukung",
        message: "Bukti pembayaran harus berupa file gambar.",
        alert: { color: "warning" },
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      openNotification({
        open: true,
        title: "Ukuran file terlalu besar",
        message: "Ukuran bukti pembayaran maksimal 5 MB.",
        alert: { color: "warning" },
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAllocations((prev) =>
        prev.map((row) =>
          String(row.id) === String(id)
            ? {
                ...row,
                paymentProof: {
                  name: file.name,
                  type: file.type,
                  dataUrl: reader.result,
                },
              }
            : row,
        ),
      );
    };
    reader.readAsDataURL(file);
  };

  const removeProof = (id) => {
    setAllocations((prev) =>
      prev.map((row) =>
        String(row.id) === String(id) ? { ...row, paymentProof: null } : row,
      ),
    );
  };

  useEffect(() => {
    if (!bisnisId) {
      setWallets([]);
      setWalletId("");
      return;
    }
    let alive = true;
    setLoadingWallet(true);
    fetchWallets(bisnisId, walletType)
      .then((rows) => {
        if (!alive) return;
        setWallets(rows);
        setWalletId("");
      })
      .catch(() => alive && setWallets([]))
      .finally(() => alive && setLoadingWallet(false));
    return () => {
      alive = false;
    };
  }, [bisnisId, walletType]);

  const openOutstandingModal = () => {
    if (isMitra && !partnerId) {
      openNotification({
        open: true,
        title: "Validasi",
        message: "Pilih mitra terlebih dahulu",
        alert: { color: "warning" },
      });
      return;
    }
    if (!bisnisId) {
      openNotification({
        open: true,
        title: "Validasi",
        message: "Pilih bisnis unit terlebih dahulu",
        alert: { color: "warning" },
      });
      return;
    }
    setModalOpen(true);
  };

  const handleModalConfirm = (rows) => {
    setAllocations((prev) => {
      const map = new Map(prev.map((a) => [String(a.id), a]));
      rows.forEach((r) => {
        const key = String(r.id);
        if (!map.has(key)) {
          map.set(key, {
            ...r,
            amount: String(r.sisa ?? r.total ?? 0),
            narasi: r.narasi || r.po_narasi || "",
          });
        }
      });
      return [...map.values()];
    });
    setModalOpen(false);
  };

  const removeAlloc = (id) => {
    setAllocations((prev) => prev.filter((a) => String(a.id) !== String(id)));
  };

  const setAmount = (id, value, max) => {
    const n = Number(value);
    const capped =
      Number.isFinite(n) && n > Number(max) ? String(max) : value;
    setAllocations((prev) =>
      prev.map((a) =>
        String(a.id) === String(id) ? { ...a, amount: capped } : a,
      ),
    );
  };

  const payloadAllocations = useMemo(
    () =>
      allocations
        .map((a) => ({
          faktur_id: Number(a.id),
          amount: Number(a.amount) || 0,
          narasi: a.narasi ? String(a.narasi).trim() : "",
          pemasok_id: a.pemasok_id,
          paymentProof: a.paymentProof,
          p2p: p2pAllocationFields(a),
        }))
        .filter((a) => a.amount > 0),
    [allocations],
  );

  const totalAlloc = payloadAllocations.reduce((s, a) => s + a.amount, 0);
  const totalManual = useMemo(
    () =>
      manualItems.reduce(
        (s, m) =>
          s +
          (Number(m.amount) ||
            (Number(m.qty || 1) * Number(m.harga_stn || 0)) ||
            0),
        0
      ),
    [manualItems]
  );
  const grandTotal = totalAlloc + totalManual;
  const pemasokCount = new Set(
    allocations.map((a) => a.pemasok_id).filter(Boolean),
  ).size;

  const { walletBalanceOf } = useWalletBalances(bisnisId);
  const selectedWallet = wallets.find(
    (w) => String(w.id) === String(walletId),
  );
  const previousAttachments = Array.isArray(detailRow?.attachments)
    ? detailRow.attachments
    : Array.isArray(detailRow?.lampiran)
      ? detailRow.lampiran
      : Array.isArray(detailRow?.files)
        ? detailRow.files
        : [];

  // Draft (rencana) does not require a wallet; posting does.
  const canSubmitBase =
    Boolean(bisnisId) &&
    payloadAllocations.length > 0 &&
    grandTotal > 0 &&
    (!isMitra || (Boolean(partnerId) && Boolean(partnerRekeningId)));

  const canSubmit = canSubmitBase;
  const canPost = canSubmitBase && Boolean(walletId) && Boolean(selectedWallet?.coa_id);

  const submit = async (post) => {
    if (!canSubmit || (post && !canPost)) {
      openNotification({
        open: true,
        title: "Validasi",
        message: post
          ? (!selectedWallet?.coa_id
            ? "Wallet belum punya COA di master bank/kas"
            : "Lengkapi bisnis, wallet, dan alokasi faktur")
          : "Lengkapi bisnis dan alokasi faktur",
        alert: { color: "warning" },
      });
      return;
    }
    setSaving(true);
    try {
      const itemNarasiList = payloadAllocations
        .map((a) => a.narasi?.trim())
        .filter(Boolean);
      const computedNarasi = itemNarasiList.length
        ? itemNarasiList.join("; ")
        : `Pembayaran ${payloadAllocations.length} faktur / ${pemasokCount} pemasok`;

      const body = {
        bisnis_id: Number(bisnisId),
        trx_date: trxDate,
        narasi: computedNarasi,
        allocations: payloadAllocations.map((a) => ({
          faktur_id: a.faktur_id,
          amount: a.amount,
          narasi: a.narasi || "",
          description: a.narasi || "",
          bukti_pembayaran: a.paymentProof?.dataUrl || undefined,
          ...a.p2p,
        })),
        post: manualItems.length > 0 ? false : Boolean(post),
      };
      if (isMitra) {
        body.paidby = "mitra";
        body.partner_id = Number(partnerId);
        body.partner_rekening_id = Number(partnerRekeningId);
        body.penerima = selectedMitra?.nama || undefined;
      }
      if (walletType === "bank") body.bank_id = Number(walletId);
      else body.kas_id = Number(walletId);

      const data = await createOrderPayment(body);

      // Tambahkan item manual (biaya admin bank / operasional / penyesuaian) jika ada
      if (manualItems.length > 0 && data?.id) {
        for (const item of manualItems) {
          await addOrderPaymentItem(data.id, {
            coa_debit: item.coa_debit ? Number(item.coa_debit) : undefined,
            qty: Number(item.qty || 1),
            harga_stn: Number(item.harga_stn || item.amount),
            description: item.description || item.narasi || undefined,
            trx_beli: item.trx_beli ? Number(item.trx_beli) : undefined,
          });
        }
        if (post) {
          await postOrderPayment(data.id, {
            coa_kredit: selectedWallet.coa_id,
            bank_id: walletType === "bank" ? Number(walletId) : undefined,
            kas_id: walletType === "kas" ? Number(walletId) : undefined,
            trx_date: trxDate,
            narasi: computedNarasi,
          });
        }
      }

      const proofs = Object.fromEntries(
        allocations
          .filter((allocation) => allocation.paymentProof?.dataUrl)
          .map((allocation) => [String(allocation.id), allocation.paymentProof]),
      );
      if (data?.id && Object.keys(proofs).length && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            `order-payment-proofs:${data.id}`,
            JSON.stringify(proofs),
          );
        } catch (_) {
          // The payment is already saved; storage limits should not block navigation.
        }
      }
      // PRD-P2PAP-001 FR-2.9: peringatan (mis. faktur kredit dibayar sebelum Invoice Masukan).
      const p2pWarnings = Array.isArray(data?.warnings) ? data.warnings : [];
      openNotification({
        open: true,
        title: "Berhasil",
        message: (post
          ? "Pembayaran dibuat & diposting"
          : "Draft pembayaran dibuat") + (p2pWarnings.length ? `. Perhatian: ${p2pWarnings.map((w) => w.message).join(" ")}` : ""),
        alert: { color: p2pWarnings.length ? "warning" : "success" },
      });
      router.push(`/orders-payments/${data?.id}`);
    } catch (err) {
      openNotification({
        open: true,
        title: "Gagal",
        message: err?.message || "Gagal menyimpan pembayaran",
        alert: { color: "error" },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Breadcrumbs
        custom
        heading="Add Pembayaran"
        links={[
          { title: "Home", to: APP_DEFAULT_PATH },
          { title: "Purchasing" },
          { title: "Orders Payments", to: "/orders-payments" },
          { title: "Add Pembayaran" },
        ]}
      />

      <MainCard title={<BtnBack href="/orders-payments" />} content>
        <Typography variant="subtitle1" fontWeight={700} mb={1}>
          Pembayaran multi-faktur (multi-pemasok, satu bisnis)
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Pilih bisnis → muat outstanding → centang faktur → alokasi nominal →
          posting dari satu kas/bank.
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              type="date"
              label="Tanggal bayar"
              InputLabelProps={{ shrink: true }}
              value={trxDate}
              onChange={(e) => setTrxDate(e.target.value)}
            />
          </Grid>
        </Grid>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              select
              fullWidth
              required
              label="Bisnis Unit *"
              value={bisnisId}
              disabled={loadingBisnis}
              onChange={(e) => {
                setBisnisId(e.target.value);
                setAllocations([]);
                setManualItems([]);
              }}
              helperText={loadingBisnis ? "Memuat bisnis unit..." : ""}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Building size={18} color="#9ca3af" />
                  </InputAdornment>
                )
              }}
            >
              <MenuItem value="" disabled>
                {loadingBisnis ? "Memuat bisnis unit..." : "Pilih bisnis unit"}
              </MenuItem>
              {bisnis.map((option) => (
                <MenuItem key={option.id} value={String(option.id)}>
                  <Stack>
                    <Typography variant="body2" fontWeight={700}>
                      {option.initial || option.kode || `Bisnis #${option.id}`}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {option.name}
                    </Typography>
                  </Stack>
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              select
              fullWidth
              label="Penerima"
              value={payeeType}
              onChange={(e) => {
                setPayeeType(e.target.value);
                setPartnerId("");
                setPartnerRekeningId("");
                setAllocations([]);
              }}
              helperText={isMitra ? "Invoice Masukan mitra (sewa alat / hutang lain-lain)" : "Faktur PO / Pengajuan Dana"}
            >
              <MenuItem value="pemasok">Pemasok / PD</MenuItem>
              <MenuItem value="mitra">Mitra (Invoice Masukan)</MenuItem>
            </TextField>
          </Grid>
          {isMitra ? (
            <>
              <Grid item xs={12} md={5}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Mitra *"
                  value={partnerId}
                  onChange={(e) => {
                    const m = mitraRows.find((x) => String(x.id) === String(e.target.value));
                    const rek = (m?.rekening || []).find((r) => r.is_default === "Y") || (m?.rekening || [])[0];
                    setPartnerId(e.target.value);
                    setPartnerRekeningId(rek ? String(rek.id) : "");
                    setAllocations([]);
                  }}
                >
                  {mitraRows.map((m) => (
                    <MenuItem key={m.id} value={String(m.id)}>
                      {m.kode} — {m.nama}{m.is_internal === "Y" ? " (internal group)" : ""}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Rekening mitra *"
                  value={partnerRekeningId}
                  disabled={!selectedMitra}
                  onChange={(e) => setPartnerRekeningId(e.target.value)}
                  helperText={selectedMitra && !(selectedMitra.rekening || []).length ? "Mitra belum punya rekening" : ""}
                >
                  {(selectedMitra?.rekening || []).map((r) => (
                    <MenuItem key={r.id} value={String(r.id)}>
                      {r.nm_bank} {r.no_rekening} a.n {r.an}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </>
          ) : null}
          <Grid item xs={12} md={3}>
            <TextField
              select
              fullWidth
              label="Tipe sumber dana"
              value={walletType}
              onChange={(e) => setWalletType(e.target.value)}
            >
              <MenuItem value="bank">Bank</MenuItem>
              <MenuItem value="kas">Kas</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField
              select
              fullWidth
              required
              label={walletType === "bank" ? "Rekening bank *" : "Kas *"}
              value={walletId}
              disabled={!bisnisId || loadingWallet}
              onChange={(e) => setWalletId(e.target.value)}
              helperText={
                loadingWallet
                  ? "Memuat rekening/kas..."
                  : selectedWallet
                    ? selectedWallet.coa_id
                      ? `COA: ${selectedWallet.coa_kode || ""} — ${selectedWallet.coa_name || ""}`
                      : "Wallet belum punya COA"
                    : bisnisId
                      ? "Pilih rekening/kas"
                      : "Pilih bisnis dulu"
              }
            >
              <MenuItem value="" disabled>
                {loadingWallet
                  ? "Memuat rekening/kas..."
                  : bisnisId
                    ? "Pilih rekening/kas"
                    : "Pilih bisnis dulu"}
              </MenuItem>
              {wallets.map((wallet) => {
                // PRD-KEU-ENT-001 §18.6a: saldo buku dompet dari mkgkeu.
                const saldo = walletBalanceOf(walletSourceKey(walletType, wallet.id));
                return (
                  <MenuItem key={wallet.id} value={String(wallet.id)}>
                    {wallet.label || wallet.name || `Wallet #${wallet.id}`}
                    {saldo ? ` — saldo ${formatWalletSaldo(saldo.balance)}` : ""}
                  </MenuItem>
                );
              })}
            </TextField>
          </Grid>
          {selectedWallet?.keu_mapping?.warning ? (
            <Grid item xs={12}>
              <KeuMappingAlert wallet={selectedWallet} />
            </Grid>
          ) : null}
        </Grid>

        <Stack direction="row" spacing={1.5} mt={2} mb={2} flexWrap="wrap">
          <Button
            variant="contained"
            onClick={openOutstandingModal}
            disabled={!bisnisId}
            startIcon={<Receipt2 size={18} />}
          >
            Muat faktur outstanding
          </Button>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => {
              if (!bisnisId) {
                openNotification({
                  open: true,
                  title: "Validasi",
                  message: "Pilih bisnis unit terlebih dahulu",
                  alert: { color: "warning" },
                });
                return;
              }
              setAddItemOpen(true);
            }}
            disabled={!bisnisId}
            startIcon={<AddCircle size={18} />}
          >
            + Tambah Item Manual / Penyesuaian
          </Button>
        </Stack>

        <Divider sx={{ mb: 2 }} />

        <Typography variant="subtitle2" fontWeight={700} mb={1}>
          Alokasi faktur
        </Typography>

        {!allocations.length ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            Belum ada alokasi. Klik &quot;Muat faktur outstanding&quot; lalu
            centang faktur yang akan dibayar.
          </Alert>
        ) : (
          <Stack spacing={1.5} sx={{ mb: 2 }}>
            {allocations.map((row) => {
              const invoiceCode = row.kdfb || row.faktur_kode || `Faktur #${row.id}`;
              const gross = Number(row.grandtotal ?? row.total) || 0;
              const remaining = Number(row.sisa) || 0;
              const amount = Number(row.amount) || 0;
              const status = row.status_label || row.sts_paid || "Outstanding";
              const proof = row.paymentProof;

              return (
                <Card
                  key={row.id}
                  variant="outlined"
                  sx={{
                    overflow: "hidden",
                    borderRadius: 2.5,
                    borderColor: "divider",
                    transition: "box-shadow 180ms ease, border-color 180ms ease",
                    "&:hover": {
                      borderColor: "primary.light",
                      boxShadow: "0 8px 24px rgba(31, 41, 55, 0.08)",
                    },
                  }}
                >
                  <Box
                    sx={(theme) => ({
                      px: { xs: 1.5, sm: 2 },
                      py: 1.25,
                      background: `linear-gradient(100deg, ${alpha(theme.palette.primary.main, 0.08)}, ${alpha(theme.palette.info.main, 0.025)})`,
                      borderBottom: "1px solid",
                      borderColor: "divider",
                    })}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ sm: "center" }}
                      spacing={1}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                        <Box
                          sx={{
                            width: 34,
                            height: 34,
                            borderRadius: 1.5,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            bgcolor: "primary.main",
                            color: "primary.contrastText",
                          }}
                        >
                          <Receipt2 size={18} />
                        </Box>
                        <Box minWidth={0}>
                          <Typography variant="subtitle2" fontWeight={800} noWrap>
                            {invoiceCode}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {row.pemasok_nama || row.partner_nama || "Pemasok belum tersedia"}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Chip
                          size="small"
                          label={status}
                          color={String(status).toLowerCase().includes("lunas") ? "success" : "warning"}
                          variant="outlined"
                        />
                        {canReschedule ? (
                          <Tooltip title="Ubah Jatuh Tempo Faktur">
                            <IconButton size="small" color="warning" onClick={() => setRescheduleTarget(row)}>
                              <CalendarEdit size={17} />
                            </IconButton>
                          </Tooltip>
                        ) : null}
                        <Tooltip title="Lihat detail faktur">
                          <IconButton size="small" color="primary" onClick={() => setDetailRow(row)}>
                            <Eye size={17} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Hapus dari alokasi">
                          <IconButton size="small" color="error" onClick={() => removeAlloc(row.id)}>
                            <Trash size={17} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>
                  </Box>

                  <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
                    <Grid container spacing={1.5}>
                      <Grid item xs={12} md={7}>
                        <Grid container spacing={1.25}>
                          <Grid item xs={12} sm={6}>
                            <InfoField
                              label="Purchase Order"
                              value={row.no_po || "—"}
                              bold
                              href={row.reff ? `/purchasing-orders/${row.reff}` : undefined}
                            />
                            {row.po_narasi ? (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                display="block"
                                sx={{
                                  fontStyle: "italic",
                                  mt: 0.5,
                                  wordBreak: "break-word",
                                  lineHeight: 1.25,
                                }}
                              >
                                Keterangan PO: {row.po_narasi}
                              </Typography>
                            ) : null}
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <InfoField
                              label="Pengajuan Dana"
                              value={row.no_pd || "—"}
                              bold
                              href={row.reff_pd ? `/pengajuan-dana/${row.reff_pd}` : undefined}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <InfoField label="Cabang" value={row.cabang_nama || "—"} />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <InfoField label="Metode" value={row.metode || "—"} />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <InfoField label="Tanggal faktur" value={formatLongDate(row.date_faktur)} />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <InfoField label="Jatuh tempo" value={formatLongDate(row.due_date)} accent={remaining > 0 ? "warning.dark" : "success.main"} />
                          </Grid>
                          <Grid item xs={12}>
                            <InfoField
                              label="Rekening tujuan"
                              value={[row.bank, row.norekening, row.penerima].filter(Boolean).join(" · ") || "Belum tersedia"}
                            />
                          </Grid>
                        </Grid>
                      </Grid>

                      <Grid item xs={12} md={5}>
                        <Box
                          sx={{
                            height: "100%",
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: "secondary.lighter",
                            border: "1px solid",
                            borderColor: "divider",
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" spacing={1}>
                            <InfoField label="Total faktur" value={money(gross)} />
                            <InfoField label="Sisa" value={money(remaining)} accent="warning.dark" />
                          </Stack>
                          <Divider sx={{ my: 1.25 }} />
                          <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                            Nominal dibayar
                          </Typography>
                          <TextField
                            fullWidth
                            size="small"
                            type="number"
                            value={row.amount}
                            onChange={(e) => setAmount(row.id, e.target.value, row.sisa)}
                            inputProps={{ min: 0, max: row.sisa, step: "0.01" }}
                            InputProps={{ startAdornment: <Typography color="text.secondary" mr={1}>Rp</Typography> }}
                          />
                          <Typography variant="caption" color="text.secondary" display="block" mt={0.75}>
                            Maksimal {money(remaining)} · {amount > 0 ? `${((amount / Math.max(remaining, 1)) * 100).toFixed(1)}% dari sisa` : "Belum dialokasikan"}
                          </Typography>
                        </Box>
                      </Grid>

                      {row.recognition_mode === "ACCRUAL_DO" ? (
                        <Grid item xs={12}>
                          <P2pAllocationPanel
                            row={row}
                            onChange={(patch) =>
                              setAllocations((prev) =>
                                prev.map((a) => (String(a.id) === String(row.id) ? { ...a, ...patch } : a)),
                              )
                            }
                          />
                        </Grid>
                      ) : null}

                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Narasi Item"
                          placeholder="Keterangan / narasi spesifik untuk baris pembayaran ini"
                          value={row.narasi || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAllocations((prev) =>
                              prev.map((a) =>
                                String(a.id) === String(row.id)
                                  ? { ...a, narasi: val }
                                  : a,
                              ),
                            );
                          }}
                        />
                      </Grid>

                      <Grid item xs={12}>
                        <ProofDropzone
                          proof={proof}
                          onSelect={(file) => handleProofFile(row.id, file)}
                          onRemove={() => removeProof(row.id)}
                        />
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              );
            })}
          </Stack>
        )}

        {/* Daftar Item Manual & Penyesuaian */}
        {manualItems.length > 0 && (
          <Box sx={{ mt: 3, mb: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Typography variant="subtitle2" fontWeight={800}>
                Item Penyesuaian / Biaya Tambahan ({manualItems.length})
              </Typography>
              <Chip
                size="small"
                color="secondary"
                variant="outlined"
                label={`Total Penyesuaian: Rp ${money(totalManual)}`}
              />
            </Stack>
            <Stack spacing={1.5}>
              {manualItems.map((item, idx) => (
                <Card
                  key={item.id || idx}
                  variant="outlined"
                  sx={{
                    borderRadius: 2,
                    borderColor: "divider",
                    bgcolor: (t) => alpha(t.palette.secondary?.lighter || t.palette.info?.light || "#f1f5f9", 0.08),
                  }}
                >
                  <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ sm: "center" }}
                      spacing={1.5}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center" minWidth={0}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 1.5,
                            display: "grid",
                            placeItems: "center",
                            bgcolor: "secondary.main",
                            color: "secondary.contrastText",
                            flexShrink: 0,
                          }}
                        >
                          <Bank size={18} />
                        </Box>
                        <Box minWidth={0}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="subtitle2" fontWeight={800} noWrap>
                              {item.description || (item.item_type === "expense" ? "Biaya Operasional / Admin Bank" : "Item Penyesuaian")}
                            </Typography>
                            <Chip
                              size="small"
                              label={item.item_type === "expense" ? "Biaya Beban" : "Faktur Tambahan"}
                              color="secondary"
                              sx={{ height: 20, fontSize: 11 }}
                            />
                          </Stack>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {item.coa_kode ? `${item.coa_kode} — ${item.coa_name}` : "COA Beban Debit"}
                            {item.faktur_kode ? ` · ${item.faktur_kode}` : ""}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Box textAlign={{ xs: "left", sm: "right" }}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {item.qty} × Rp {money(item.harga_stn)}
                          </Typography>
                          <Typography variant="subtitle2" fontWeight={800} color="primary.main">
                            Rp {money(item.amount || item.subtotal || item.qty * item.harga_stn)}
                          </Typography>
                        </Box>
                        <Tooltip title="Hapus item penyesuaian">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => {
                              setManualItems((prev) => prev.filter((_, i) => i !== idx));
                            }}
                          >
                            <Trash size={16} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Box>
        )}

        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ sm: "center" }}
          spacing={2}
        >
          <Alert severity="info" sx={{ flex: 1 }}>
            Total alokasi: <strong>{money(grandTotal)}</strong>
            {manualItems.length > 0 ? (
              <span>
                {" "}(Faktur: {money(totalAlloc)} + Penyesuaian: {money(totalManual)})
              </span>
            ) : null}
            {" "}· {payloadAllocations.length} faktur
            {manualItems.length > 0 ? ` · ${manualItems.length} item manual` : ""}
            {" "}· {pemasokCount} pemasok
          </Alert>
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              disabled={saving}
              onClick={() => router.push("/orders-payments")}
            >
              Batal
            </Button>
            <Button
              variant="outlined"
              disabled={saving || !canSubmit}
              onClick={() => submit(false)}
            >
              {saving ? "Menyimpan…" : "Simpan draft"}
            </Button>
            <Button
              variant="contained"
              disabled={saving || !canPost}
              onClick={() => submit(true)}
            >
              {saving ? "Memposting…" : "Posting bayar"}
            </Button>
          </Stack>
        </Stack>
      </MainCard>

      <OutstandingModal
        open={modalOpen}
        bisnisId={bisnisId}
        paidby={isMitra ? "mitra" : ""}
        partnerId={partnerId}
        excludeIds={allocations.map((a) => a.id)}
        onClose={() => setModalOpen(false)}
        onConfirm={handleModalConfirm}
      />

      <AddItemDialog
        open={addItemOpen}
        onClose={() => setAddItemOpen(false)}
        bisnisId={bisnisId}
        existingInvoices={allocations.map((a) => ({
          trx_beli: a.id,
          faktur_kode: a.kdfb || a.faktur_kode || `Faktur #${a.id}`,
        }))}
        onAddLocal={(item) => {
          setManualItems((prev) => [...prev, item]);
          openNotification({
            open: true,
            title: "Item Ditambahkan",
            message: `${item.description || "Item penyesuaian"} ditambahkan ke daftar pembayaran`,
            alert: { color: "success" },
          });
        }}
      />

      <Dialog
        open={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  display: "grid",
                  placeItems: "center",
                  bgcolor: (t) => alpha(t.palette.primary.main, 0.12),
                  color: "primary.main"
                }}
              >
                <Receipt2 size={22} />
              </Box>
              <Stack>
                <Typography variant="h6" fontWeight={800} lineHeight={1.1}>
                  Detail Faktur
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {detailRow?.kdfb || detailRow?.faktur_kode || "—"}
                </Typography>
              </Stack>
            </Stack>
            <Chip
              size="small"
              label={detailRow?.status_label || detailRow?.sts_paid || "bersisa"}
              color={detailRow?.status_label === "Lunas" ? "success" : "warning"}
              variant="outlined"
              sx={{ textTransform: "capitalize" }}
            />
          </Stack>
        </DialogTitle>
        <DialogContent dividers sx={{ px: 3 }}>
          {detailRow ? (
            <Stack spacing={2.5}>
              {/* Sumber berkas PO & PD */}
              <SectionCard
                icon={<CardReceive size={18} />}
                title="Sumber Berkas"
                accent="#6366f1"
              >
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <InfoField label="Purchase Order (PO)" value={detailRow.no_po || "—"} bold />
                    {detailRow.po_narasi ? (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ fontStyle: "italic", mt: 0.5, wordBreak: "break-word" }}
                      >
                        Keterangan PO: {detailRow.po_narasi}
                      </Typography>
                    ) : null}
                    {detailRow.reff_po ? (
                      <Typography variant="caption" color="text.secondary">
                        Ref: {detailRow.reff_po}
                      </Typography>
                    ) : null}
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <InfoField label="Pengajuan Dana (PD)" value={detailRow.no_pd || "—"} bold />
                    {detailRow.reff_pd ? (
                      <Typography variant="caption" color="text.secondary">
                        Ref: {detailRow.reff_pd}
                      </Typography>
                    ) : null}
                  </Grid>
                </Grid>
              </SectionCard>

              {/* Informasi Pemasok */}
              <SectionCard
                icon={<Receipt2 size={18} />}
                title="Informasi Faktur"
                accent="#0ea5e9"
              >
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <InfoField label="Pemasok" value={detailRow.pemasok_nama || "—"} bold />
                    <Typography variant="caption" color="text.secondary">
                      {detailRow.pemasok_alamat || detailRow.pemasok_kode || ""}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <InfoField label="Metode" value={detailRow.metode || "—"} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <InfoField
                      label="Unit Bisnis"
                      value={
                        detailRow.bisnis_kode && detailRow.bisnis_nama
                          ? `${detailRow.bisnis_kode} — ${detailRow.bisnis_nama}`
                          : detailRow.bisnis_nama || detailRow.bisnis_kode || "—"
                      }
                      bold
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <InfoField label="Cabang" value={detailRow.cabang_nama || "—"} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <InfoField
                      label="Tanggal Faktur"
                      value={formatLongDate(detailRow.date_faktur || detailRow.created_at)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <InfoField label="Jatuh Tempo" value={formatLongDate(detailRow.due_date)} />
                  </Grid>
                </Grid>
              </SectionCard>

              {/* Rekening tujuan transfer */}
              <SectionCard
                icon={<Bank size={18} />}
                title="Rekening Tujuan Transfer"
                accent="#10b981"
              >
                {detailRow.norekening || detailRow.bank || detailRow.penerima ? (
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <InfoField label="Bank" value={detailRow.bank || "—"} bold />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <InfoField label="Nomor Rekening" value={detailRow.norekening || "—"} bold />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <InfoField label="Atas Nama" value={detailRow.penerima || "—"} />
                    </Grid>
                  </Grid>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Tidak ada informasi rekening tujuan.
                  </Typography>
                )}
              </SectionCard>

              {/* Berkas dari proses sebelumnya */}
              <SectionCard
                icon={<Gallery size={18} />}
                title="Berkas dari Proses Sebelumnya"
                accent="#f59e0b"
              >
                {previousAttachments.length > 0 ? (
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} flexWrap="wrap" useFlexGap>
                    {previousAttachments.map((att, idx) => {
                      const url = attachmentUrl(att);
                      if (!url) return null;
                      const name = attachmentName(att, idx);
                      return isImageAttachment(att) ? (
                        <Tooltip key={`${url}-${idx}`} title={`${name} · Klik untuk membuka`}>
                          <Box
                            component="a"
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              display: "block",
                              width: { xs: "100%", sm: 138 },
                              height: 110,
                              borderRadius: 2,
                              overflow: "hidden",
                              border: "1px solid",
                              borderColor: "divider",
                              bgcolor: "background.default",
                              "&:hover img": { transform: "scale(1.05)" },
                            }}
                          >
                            <Box
                              component="img"
                              src={url}
                              alt={name}
                              sx={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                transition: "transform 0.2s ease",
                              }}
                            />
                          </Box>
                        </Tooltip>
                      ) : (
                        <Box
                          key={`${url}-${idx}`}
                          component="a"
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            width: { xs: "100%", sm: 250 },
                            minHeight: 64,
                            px: 1.25,
                            py: 1,
                            borderRadius: 2,
                            color: "text.primary",
                            textDecoration: "none",
                            border: "1px solid",
                            borderColor: "divider",
                            bgcolor: "background.default",
                            "&:hover": { borderColor: "primary.main", bgcolor: "primary.lighter" },
                          }}
                        >
                          <Gallery size={22} />
                          <Typography variant="body2" fontWeight={600} noWrap title={name}>
                            {name}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Stack>
                ) : (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2" color="text.secondary">
                      Tidak ada berkas dari proses sebelumnya.
                    </Typography>
                  </Stack>
                )}
              </SectionCard>

              {/* Ringkasan nominal */}
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  bgcolor: (t) => alpha(t.palette.primary.main, 0.04),
                  border: "1px solid",
                  borderColor: "divider"
                }}
              >
                <Grid container spacing={2}>
                  <Grid item xs={4}>
                    <InfoField label="Total" value={money(detailRow.grandtotal ?? detailRow.total)} bold />
                  </Grid>
                  <Grid item xs={4}>
                    <InfoField label="Sisa" value={money(detailRow.sisa ?? detailRow.total)} bold accent="error.main" />
                  </Grid>
                  <Grid item xs={4}>
                    <InfoField label="Kode Bayar" value={detailRow.kdbayar || "Belum ada"} />
                  </Grid>
                </Grid>
              </Box>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, display: "flex", justifyContent: "space-between" }}>
          {canReschedule ? (
            <Button
              variant="outlined"
              color="warning"
              startIcon={<CalendarEdit size={16} />}
              onClick={() => setRescheduleTarget(detailRow)}
            >
              Ubah Jatuh Tempo
            </Button>
          ) : <Box />}
          <Button variant="outlined" onClick={() => setDetailRow(null)}>
            Tutup
          </Button>
        </DialogActions>
      </Dialog>

      <RescheduleDueDateModal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        faktur={rescheduleTarget}
        permissions={permissions}
        onSuccess={(updated) => {
          if (detailRow && (detailRow.id === updated.id || detailRow.kdfb === updated.kdfb)) {
            setDetailRow((prev) => (prev ? { ...prev, due_date: updated.due_date } : null));
          }
          setAllocations((prev) =>
            prev.map((item) =>
              item.id === updated.id || item.kdfb === updated.kdfb
                ? { ...item, due_date: updated.due_date }
                : item
            )
          );
        }}
      />
    </>
  );
}

function SectionCard({ icon, title, accent, children }) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
          <Box sx={{ color: accent, display: "flex" }}>{icon}</Box>
          <Typography variant="subtitle2" fontWeight={700}>
            {title}
          </Typography>
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

function InfoField({ label, value, bold = false, accent = "text.primary", href }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      {href ? (
        <Typography
          component={NextLink}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          variant="body2"
          fontWeight={bold ? 700 : 500}
          color="primary"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            textDecoration: "none",
            wordBreak: "break-word",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          {value}
          <OpenInNewOutlinedIcon sx={{ fontSize: 14, color: "text.secondary" }} />
        </Typography>
      ) : (
        <Typography
          variant="body2"
          fontWeight={bold ? 700 : 500}
          color={accent}
          sx={{ wordBreak: "break-word" }}
        >
          {value}
        </Typography>
      )}
    </Box>
  );
}
