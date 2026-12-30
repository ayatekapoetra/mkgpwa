import useSWR, { mutate } from "swr";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

// Project-imports
import { fetcher } from "utils/axios";
import {
  useOfflineStorage,
  getOfflineData,
  removeOfflineData,
  clearOfflineDataByPrefix,
} from "lib/useOfflineStorage";
import { getMenuIcon } from "utils/getMenuIcon";

const initialState = {
  openedItem: "dashboard",
  openedComponent: "buttons",
  openedHorizontalItem: null,
  isDashboardDrawerOpened: false,
  isComponentDrawerOpened: true,
};

export const endpoints = {
  key: "/menu",
  master: "master",
  user: "/user-menu",
  submenu: "/submenu",
  listMenu: "/list-menu",

  keySetting: "/setting/akses-menu/list",
};

export const USER_MENU_CACHE_PREFIX = "user-menu-";
export const USER_MENU_SWR_KEY = endpoints.key + endpoints.user;
export const LAST_USER_MENU_KEY = "mkg_last_user_menu_key";

export const getUserMenuCacheKey = (userId) =>
  userId != null && `${userId}`.length > 0
    ? `${USER_MENU_CACHE_PREFIX}${userId}`
    : null;

const readStoredMenuKey = () => {
  if (typeof window === "undefined") return null;
  try {
    return (
      window.sessionStorage?.getItem(LAST_USER_MENU_KEY) ||
      window.localStorage?.getItem(LAST_USER_MENU_KEY) ||
      null
    );
  } catch (_e) {
    return null;
  }
};

const writeStoredMenuKey = (key) => {
  if (typeof window === "undefined" || !key) return;
  try {
    window.sessionStorage?.setItem(LAST_USER_MENU_KEY, key);
    window.localStorage?.setItem(LAST_USER_MENU_KEY, key);
  } catch (_e) {}
};

const removeStoredMenuKey = () => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage?.removeItem(LAST_USER_MENU_KEY);
    window.localStorage?.removeItem(LAST_USER_MENU_KEY);
  } catch (_e) {}
};

/** Same shape as BE unauthenticated fallback (BR-6). */
export const HOME_ONLY_MENU = {
  dashboard: {
    id: "group-dashboard",
    title: "dashboard",
    type: "group",
    icon: "dashboard",
    children: [
      {
        id: "home",
        title: "Home",
        type: "item",
        url: "/home",
        icon: "home",
      },
    ],
  },
};

/**
 * Clear all per-user menu caches from IndexedDB + SWR (BR-3).
 * Call from every logout handler.
 */
export async function clearUserMenuCaches() {
  removeStoredMenuKey();
  await clearOfflineDataByPrefix("menu", USER_MENU_CACHE_PREFIX);
  // Legacy key before per-user keys (write-only path on older builds).
  await removeOfflineData("menu", "user-menu");
  await mutate(USER_MENU_SWR_KEY, undefined, { revalidate: false });
}

/**
 * FUEL-005 REV-3: menu Purchase Order, Penerimaan, Solar Keluar, Transfer dan Stok Solar
 * digabung di FE menjadi satu item "Transaksi" (data BE/izin/submenu tidak berubah).
 */
export const FUEL_TRANSAKSI_ID = "fuel-transaksi";
// FUEL-008: tab "Cabang" (tab PERTAMA) tanpa submenu BE (izin = Master Fuel, PRD R7); ditambahkan FE di depan tab Transaksi.
export const FUEL_BRANCH_URL = "/fuel-management/branch";
export const withFuelBranchTab = (tabs) =>
  Array.isArray(tabs) && tabs.length ? [{ title: "Cabang", url: FUEL_BRANCH_URL }, ...tabs] : [];
export const FUEL_TRANSAKSI_URLS = [
  "/fuel-management/purchase-orders",
  "/fuel-management/receipts",
  "/fuel-management/dispensing",
  "/fuel-management/transfers",
  "/fuel-management/stock",
  "/fuel-management/soundings", // FUEL-007: Sonding Tutup
  "/fuel-management/opnames", // FUEL-ACC-001: Opname Solar
  "/fuel-management/period-close", // FUEL-ACC-001: Tutup Bulan Solar
];

const normalizePath = (value) =>
  typeof value === "string" ? value.split(/[?#]/)[0].replace(/\/+$/, "") : "";

/** true bila pathname sama dengan prefix atau berada di bawahnya (/new, /[id], /edit). */
export const pathMatchesPrefix = (pathname, prefix) => {
  const path = normalizePath(pathname);
  const base = normalizePath(prefix);
  if (!path || !base) return false;
  return path === base || path.startsWith(`${base}/`);
};

/** Aktif: url persis, atau (khusus Transaksi) salah satu url tab beserta sub-url-nya. */
export const isMenuItemActive = (item, pathname) => {
  if (!item) return false;
  if (item.url && item.url === pathname) return true;
  if (Array.isArray(item.matchPrefixes)) {
    return item.matchPrefixes.some((prefix) => pathMatchesPrefix(pathname, prefix));
  }
  return false;
};

/** Tab aktif (url) berdasarkan prefix pathname; null bila tidak ada. */
export const getActiveFuelTabUrl = (tabs, pathname) => {
  const found = (tabs || []).find((tab) => pathMatchesPrefix(pathname, tab.url));
  return found ? found.url : null;
};

/** Cari item Transaksi (hasil mergeFuelTransaksiMenu) di pohon menu; kembalikan daftar tab-nya. */
export const findFuelTransaksiTabs = (items) => {
  if (!Array.isArray(items)) return [];
  for (const item of items) {
    if (item?.id === FUEL_TRANSAKSI_ID && Array.isArray(item.tabs)) return item.tabs;
    const nested = findFuelTransaksiTabs(item?.children);
    if (nested.length) return nested;
  }
  return [];
};

const fuelTabIndex = (url) => FUEL_TRANSAKSI_URLS.indexOf(normalizePath(url));

/**
 * Fungsi murni. Gabungkan anak menu berurl 5 halaman Transaksi menjadi satu item
 * (type item, url = tab pertama yang dimiliki user). Node tanpa perubahan dikembalikan
 * dengan referensi yang sama sehingga menu non-fuel identik.
 */
export const mergeFuelTransaksiMenu = (items) => {
  if (!Array.isArray(items)) return items;
  let changed = false;

  const mapped = items.map((item) => {
    if (!item || !Array.isArray(item.children)) return item;
    const next = mergeFuelTransaksiMenu(item.children);
    if (next === item.children) return item;
    changed = true;
    return { ...item, children: next };
  });

  const members = mapped.filter(
    (item) => item && item.type !== "group" && item.type !== "collapse" && fuelTabIndex(item.url) >= 0,
  );

  if (!members.length) return changed ? mapped : items;

  const tabs = [...members]
    .sort((a, b) => fuelTabIndex(a.url) - fuelTabIndex(b.url))
    .map((m) => ({ title: m.title, url: normalizePath(m.url) }));

  const first = mapped.indexOf(members[0]);
  const transaksi = {
    id: FUEL_TRANSAKSI_ID,
    title: "Transaksi",
    type: "item",
    url: tabs[0].url,
    icon: members[0].icon,
    tabs,
    matchPrefixes: [FUEL_BRANCH_URL, ...tabs.map((t) => t.url)],
  };

  const result = [];
  mapped.forEach((item, index) => {
    if (index === first) result.push(transaksi);
    if (!members.includes(item)) result.push(item);
  });
  return result;
};

/**
 * FUEL-006: item "Laporan" (submenu fuel-management-reports, url /fuel-management/reports) ditaruh
 * tepat setelah "Transaksi" (Master | Transaksi | Laporan) dan aktif untuk semua sub-url laporan.
 * Fungsi murni; node tanpa perubahan dikembalikan dengan referensi yang sama.
 */
export const FUEL_LAPORAN_URL = "/fuel-management/reports";
export const mergeFuelLaporanMenu = (items) => {
  if (!Array.isArray(items)) return items;
  let changed = false;
  const mapped = items.map((item) => {
    if (!item || !Array.isArray(item.children)) return item;
    const next = mergeFuelLaporanMenu(item.children);
    if (next === item.children) return item;
    changed = true;
    return { ...item, children: next };
  });
  const idx = mapped.findIndex(
    (item) => item && item.type !== "group" && item.type !== "collapse" && normalizePath(item.url) === FUEL_LAPORAN_URL,
  );
  if (idx < 0) return changed ? mapped : items;
  const laporan = { ...mapped[idx], title: "Laporan", matchPrefixes: [FUEL_LAPORAN_URL] };
  const rest = mapped.filter((_, i) => i !== idx);
  const after = rest.findIndex((item) => item?.id === FUEL_TRANSAKSI_ID);
  rest.splice(after >= 0 ? after + 1 : rest.length, 0, laporan);
  return rest;
};

const menuIconsCache = new WeakMap();

const transformMenuIcons = (menuItems) => {
  if (!Array.isArray(menuItems)) return menuItems;

  const cached = menuIconsCache.get(menuItems);
  if (cached) return cached;

  const transformed = menuItems.map((item) => {
    const nextItem = { ...item };

    if (item.icon && typeof item.icon === "string") {
      nextItem.icon = getMenuIcon(item.icon);
    }

    if (item.url === "/laporan/summary-breakdown") {
      nextItem.icon = getMenuIcon("health");
    }

    if (item.children && Array.isArray(item.children)) {
      nextItem.children = transformMenuIcons(item.children);
    }

    return nextItem;
  });

  menuIconsCache.set(menuItems, transformed);
  return transformed;
};

export function useGetMenu() {
  const { data: session, status } = useSession();
  const userId = session?.id ?? session?.token?.id ?? null;
  const sessionCacheKey = getUserMenuCacheKey(userId);

  const [offlineMenu, setOfflineMenu] = useState(null);
  const [hydrateDone, setHydrateDone] = useState(false);
  const [loadedKey, setLoadedKey] = useState(null);

  useEffect(() => {
    let cancelled = false;

    if (status === "unauthenticated") {
      removeStoredMenuKey();
      setLoadedKey(null);
      setOfflineMenu(null);
      setHydrateDone(true);
      return undefined;
    }

    // AC-05 / BR-1 guard: Never hydrate or use cache before session.user.id is verified.
    if (status === "loading" || !sessionCacheKey) {
      if (loadedKey !== null) {
        setLoadedKey(null);
        setOfflineMenu(null);
      }
      return undefined;
    }

    // Keep session storage in sync with verified user session only
    writeStoredMenuKey(sessionCacheKey);

    if (loadedKey === sessionCacheKey) {
      return undefined;
    }

    (async () => {
      try {
        const cached = await getOfflineData("menu", sessionCacheKey);
        if (!cancelled) {
          setLoadedKey(sessionCacheKey);
          setOfflineMenu(cached ?? null);
          setHydrateDone(true);
        }
      } catch (_err) {
        if (!cancelled) {
          setLoadedKey(sessionCacheKey);
          setOfflineMenu(null);
          setHydrateDone(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionCacheKey, status, loadedKey]);

  const isAuthenticated = status === "authenticated" && Boolean(sessionCacheKey);
  const isKeyMatched = loadedKey === sessionCacheKey;
  const hasOfflineCache = isKeyMatched && Boolean(offlineMenu?.dashboard?.children);
  const shouldFetch = isAuthenticated && hydrateDone && isKeyMatched;
  const swrKey = shouldFetch ? USER_MENU_SWR_KEY : null;

  const { data, isLoading, error, isValidating } = useSWR(swrKey, fetcher, {
    fallbackData: hasOfflineCache ? offlineMenu : undefined,
    revalidateIfStale: !hasOfflineCache,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    // Cache hit → no network (1x per login session). Empty cache → fetch once.
    revalidateOnMount: !hasOfflineCache,
    dedupingInterval: 60000,
  });

  useOfflineStorage("menu", sessionCacheKey, data);

  const transformedData = useMemo(() => {
    // Identity guard: only expose menu items when user is authenticated AND cache key matches verified session
    if (!isAuthenticated || !isKeyMatched) return null;

    const source = data?.dashboard?.children
      ? data
      : offlineMenu?.dashboard?.children
        ? offlineMenu
        : error && !hasOfflineCache
          ? HOME_ONLY_MENU
          : null;

    if (!source?.dashboard?.children) {
      return null;
    }

    return {
      ...source,
      dashboard: {
        ...source.dashboard,
        children: transformMenuIcons(
          mergeFuelLaporanMenu(mergeFuelTransaksiMenu(source.dashboard.children)),
        ),
      },
    };
  }, [data, offlineMenu, error, hasOfflineCache, isAuthenticated, isKeyMatched]);

  const usingHomeFallback = Boolean(
    error && !hasOfflineCache && !data?.dashboard?.children,
  );

  const memoizedValue = useMemo(
    () => ({
      menu: transformedData?.dashboard,
      menuLoading: hasOfflineCache
        ? false
        : status === "loading" ||
          !hydrateDone ||
          (isLoading && !hasOfflineCache) ||
          (isAuthenticated && !hasOfflineCache && data === undefined && !error),
      menuError: error || null,
      menuValidating: isValidating,
      menuEmpty: hydrateDone && !isLoading && !transformedData?.dashboard,
      menuFromCache: hasOfflineCache && !data,
      menuHomeFallback: usingHomeFallback,
    }),
    [
      transformedData,
      error,
      isLoading,
      isValidating,
      hydrateDone,
      hasOfflineCache,
      data,
      usingHomeFallback,
      status,
      isAuthenticated,
    ],
  );

  return memoizedValue;
}

export function useGetMenuMaster() {
  const { data, isLoading } = useSWR(
    endpoints.key + endpoints.master,
    () => initialState,
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  const memoizedValue = useMemo(
    () => ({
      menuMaster: data || initialState,
      menuMasterLoading: isLoading,
    }),
    [data, isLoading],
  );

  return memoizedValue;
}

export function useGetListMenu() {
  const { data, isLoading, error, isValidating } = useSWR(
    endpoints.key + endpoints.listMenu,
    fetcher,
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
    },
  );

  useOfflineStorage("menu", "list-menu", data);

  const memoizedValue = useMemo(
    () => ({
      data: data?.rows,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      dataEmpty: !isLoading && !data?.rows?.length,
    }),
    [data, isLoading, error, isValidating],
  );

  return memoizedValue;
}

export function useGetAllSubMenu() {
  const { data, isLoading, error, isValidating } = useSWR(
    endpoints.key + endpoints.submenu,
    fetcher,
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
    },
  );

  useOfflineStorage("menu", "all-submenu", data);

  const memoizedValue = useMemo(
    () => ({
      data: data?.rows,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      dataEmpty: !isLoading && !data?.rows?.length,
    }),
    [data, isLoading, error, isValidating],
  );

  return memoizedValue;
}

export function useGetSubMenu(menuId = "") {
  const { data, isLoading, error, isValidating } = useSWR(
    menuId ? `${endpoints.key}${endpoints.submenu}?menu_id=${menuId}` : null,
    fetcher,
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
    },
  );

  useOfflineStorage("menu", "submenu", data);

  const memoizedValue = useMemo(
    () => ({
      data: data?.rows,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      dataEmpty: !isLoading && !data?.rows?.length,
    }),
    [data, isLoading, error, isValidating],
  );

  return memoizedValue;
}

export function useGetUserAccess(params = {}) {
  const queryString = new URLSearchParams(params).toString();
  const url = `${endpoints.keySetting}${queryString ? `?${queryString}` : ""}`;

  const { data, isLoading, error, isValidating } = useSWR(url, fetcher, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
  });

  useOfflineStorage("menu", "user-access", data);

  const memoizedValue = useMemo(
    () => ({
      data: data?.rows,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      dataEmpty: !isLoading && !data?.rows?.data?.length,
    }),
    [data, isLoading, error, isValidating],
  );

  return memoizedValue;
}

export function useShowUserAccess(id) {
  const { data, isLoading, error } = useSWR(
    id ? `${endpoints.keySetting}?user_id=${id}&perPages=100` : null,
    fetcher,
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  const memoizedValue = useMemo(
    () => ({
      data: data?.rows?.data || [],
      dataLoading: isLoading,
      dataError: error,
    }),
    [data, isLoading, error],
  );

  return memoizedValue;
}

export function handlerComponentDrawer(isComponentDrawerOpened) {
  // to update local state based on key

  mutate(
    endpoints.key + endpoints.master,
    (currentMenuMaster) => {
      return { ...currentMenuMaster, isComponentDrawerOpened };
    },
    false,
  );
}

export function handlerActiveComponent(openedComponent) {
  // to update local state based on key

  mutate(
    endpoints.key + endpoints.master,
    (currentMenuMaster) => {
      return { ...currentMenuMaster, openedComponent };
    },
    false,
  );
}

export function handlerDrawerOpen(isDashboardDrawerOpened) {
  // to update local state based on key

  mutate(
    endpoints.key + endpoints.master,
    (currentMenuMaster) => {
      return { ...currentMenuMaster, isDashboardDrawerOpened };
    },
    false,
  );
}

export function handlerHorizontalActiveItem(openedHorizontalItem) {
  // to update local state based on key

  mutate(
    endpoints.key + endpoints.master,
    (currentMenuMaster) => {
      return { ...currentMenuMaster, openedHorizontalItem };
    },
    false,
  );
}

export function handlerActiveItem(openedItem) {
  // to update local state based on key

  mutate(
    endpoints.key + endpoints.master,
    (currentMenuMaster) => {
      return { ...currentMenuMaster, openedItem };
    },
    false,
  );
}
