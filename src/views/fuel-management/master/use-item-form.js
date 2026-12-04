'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage, fieldErrors, getFuelItem, saveFuelItem } from 'api/fuel-management';
import { openNotification } from 'api/notification';

// Hook bersama dialog: muat item (edit), simpan, kelola error per kolom & double-submit.
export default function useItemForm({ tab, id, initial, fromRow, onSaved, successLabel }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(!!id);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [similar, setSimilar] = useState(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError('');
    try {
      const row = await getFuelItem(tab, id);
      setValues(fromRow(row));
    } catch (err) {
      setLoadError(errorMessage(err, 'Gagal memuat data'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, id]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => {
      if (!e[name]) return e;
      const rest = { ...e };
      delete rest[name];
      return rest;
    });
  };

  const submit = async (validate, toPayload) => {
    const found = validate(values);
    setErrors(found);
    setFormError('');
    setSimilar(null);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = await saveFuelItem(tab, id, toPayload(values));
      openNotification({ open: true, title: 'success', message: successLabel(values, !!id), alert: { color: 'success' } });
      onSaved(res);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors((e) => ({ ...e, ...fe }));
      const sim = err?.response?.data?.rows?.similar || err?.response?.data?.similar || null;
      setSimilar(Array.isArray(sim) && sim.length ? sim : null);
      setFormError(errorMessage(err, 'Gagal menyimpan data'));
    } finally {
      setSaving(false);
    }
  };

  return { values, setValues, set, errors, setErrors, loading, loadError, load, saving, formError, similar, submit };
}
