import useSWR, { mutate } from "swr";

import axiosServices, { fetcher } from "utils/axios";

// Edit Profile (menu header) — backend: be/start/routes.js /account/profile & /mobile/account/update-password
export const endpoints = {
  profile: "/account/profile",
  password: "/mobile/account/update-password",
};

// 401 "password saat ini salah" tidak boleh memicu redirect login; fitur ini butuh koneksi (tanpa antrean offline)
const requestConfig = { skipAuthRedirect: true, skipOfflineQueue: true, retryCount: 0 };

export function useMyProfile() {
  const { data, error, isLoading } = useSWR(endpoints.profile, fetcher, { revalidateOnFocus: false });
  return { data: data?.rows || null, error, loading: isLoading };
}

export async function saveMyProfile(values) {
  const res = await axiosServices.post(endpoints.profile, values, requestConfig);
  await mutate(endpoints.profile, res.data, false);
  return res.data;
}

export async function changeMyPassword(values) {
  const res = await axiosServices.post(endpoints.password, values, requestConfig);
  return res.data;
}

/** Error backend ({ message, errors: { field: [..] } }) → { message, fields: { field: 'pesan' } }. */
export function profileError(error, fallback = "Gagal menyimpan") {
  const body = error?.response?.data || error || {};
  const fields = Object.fromEntries(
    Object.entries(body.errors || {}).map(([k, v]) => [k, Array.isArray(v) ? v.join(", ") : String(v)]),
  );
  return { message: body.diagnostic?.message || body.message || fallback, fields };
}
