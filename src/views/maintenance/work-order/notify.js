import { openNotification } from 'api/notification';
import { describeWorkOrderError, WO_ERROR_TOAST_MS } from './error-message';

// `border` is the Alert variant the theme colors per severity (red/green/yellow/blue);
// the previous `variant: 'alert'` is not an Alert variant, so every toast rendered uncolored
// under the default title "info".
const TOAST_VARIANT = 'border';

const DEFAULT_TITLES = {
  success: 'Berhasil',
  warning: 'Perhatian',
  error: 'Gagal',
  info: 'Informasi'
};

export function notifyWorkOrder(color, message, { title } = {}) {
  openNotification({
    open: true,
    title: title || DEFAULT_TITLES[color] || DEFAULT_TITLES.info,
    message,
    alert: { color },
    variant: TOAST_VARIANT
  });
}

export function notifyWorkOrderError(error, failedTitle) {
  const failed = describeWorkOrderError(error, failedTitle);
  openNotification({
    open: true,
    title: failed.title,
    message: failed.message,
    alert: { color: 'error' },
    variant: TOAST_VARIANT,
    autoHideDuration: WO_ERROR_TOAST_MS
  });
}
