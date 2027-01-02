// Icon imports from iconsax-react
import {
  Android,
  Diagram,
  Building,
  Truck,
  TruckFast,
  Box,
  BoxAdd,
  BoxRemove,
  BoxSearch,
  Layer,
  Location,
  Task,
  TaskSquare,
  Profile,
  Profile2User,
  Buildings,
  Buildings2,
  Ship,
  ReceiptItem,
  Receipt21,
  BoxTime,
  NoteText,
  ClipboardText,
  Shield,
  ShieldTick,
  Book,
  Category,
  Windows,
  Home2,
  House2,
  HomeTrendUp,
  SmartCar,
  DocumentText,
  MaximizeCircle,
  CardCoin,
  Radar2,
  Setting2,
  PresentionChart,
  Avalanche,
  FingerScan,
  Building4,
  Building3,
  ProgrammingArrows,
  FavoriteChart,
  Health,
  Bag,
  ShoppingBag,
  I3DRotate,
  CloudNotif,
  MessageNotif,
  BagHappy,
  Crown1,
  TextalignLeft,
  TableDocument,
  ShoppingCart,
  CardTick1,
  Messages2,
  Setting3,
  WalletMoney,
  EmptyWallet,
  Danger,
  SearchStatus,
  UsdCoin,
  MoneySend,
  TruckTick,
  Hospital,
  Lifebuoy,
  Framer,
  GasStation,
  Clock
} from 'iconsax-react';

const normalizeIconKey = (value) =>
  value
    ? value
        .toString()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
    : '';

// Icon mapping object
const iconMap = {
  home: Home2,
  home2: Home2,
  dashboard: HomeTrendUp,
  diagram: Diagram,
  building: Building,
  buildings: Buildings,
  buildings2: Buildings2,
  truck: Truck,
  truckFast: TruckFast,
  box: Box,
  layer: Layer,
  location: Location,
  task: Task,
  taskSquare: TaskSquare,
  profile: Profile,
  profile2User: Profile2User,
  people: Profile2User,
  ship: Ship,
  receiptItem: ReceiptItem,
  // PRD-KEU-ENT-001 §18: Cashier › Petty Cash Expenses (pengeluaran tunai kas kecil).
  emptyWallet: EmptyWallet,
  EmptyWallet: EmptyWallet,
  // PRD-KSB-001: Cashier › Pinjaman Karyawan
  MoneySend: MoneySend,
  noteText: NoteText,
  clipboardText: ClipboardText,
  shield: Shield,
  shieldTick: ShieldTick,
  permission: ShieldTick,
  book: Book,
  category: Category,
  windows: Windows,
  page: DocumentText,
  documentText: DocumentText,
  maximizeCircle: MaximizeCircle,
  cardCoin: CardCoin,
  radar2: Radar2,
  setting: Setting2,
  setting2: Setting2,
  presentionChart: PresentionChart,
  smartcar: SmartCar,
  avalanche: Avalanche,
  android: Android,
  health: Health,
  Building4: Building4,
  Building3: Building3,
  FingerScan: FingerScan,
  ProgrammingArrows: ProgrammingArrows,
  FavoriteChart: FavoriteChart,
  BoxTime: BoxTime,
  bag: Bag,
  ShoppingBag: ShoppingBag,
  warehouse: House2,
  transferpart: I3DRotate,
  CloudNotif: CloudNotif,
  MessageNotif: MessageNotif,
  BagHappy: BagHappy,
  Crown1: Crown1,
  TextalignLeft: TextalignLeft,
  TableDocument: TableDocument,
  ShoppingCart: ShoppingCart,
  TruckFast: TruckFast,
  CardTick1: CardTick1,
  Messages2: Messages2,
  Setting3: Setting3,
  BoxAdd: BoxAdd,
  BoxRemove: BoxRemove,
  BoxSearch: BoxSearch,
  WalletMoney: WalletMoney,
  danger: Danger,
  SearchStatus: SearchStatus,
  UsdCoin: UsdCoin,
  TruckTick: TruckTick,
  Hospital: Hospital,
  Lifebuoy: Lifebuoy,
  Receipt21: Receipt21,
  // Antrian Koreksi Faktur (sys_submenupermission id 64, icon 'Clock')
  Clock: Clock,
  // Aliases for common names`
  dom: Diagram,
  equipment: Truck,
  fleetassignment: Truck,
  truckremove: Health,
  barang: Box,
  material: Layer,
  PresentionChart: PresentionChart,
  Framer: Framer,
  GasStation: GasStation,
  fuel: GasStation,
  'lokasi-kerja': Location,
  'kegiatan-kerja': Task,
  penyewa: Profile2User,
  cabang: Buildings,
  'delivery-order': TruckFast,
  do: TruckFast,
  'shipping-order': Ship,
  so: BoxTime,
  'penugasan-kerja': ClipboardText,
  'user-access': ShieldTick,
};

const normalizedIconMap = Object.fromEntries(
  Object.entries(iconMap).map(([key, component]) => [normalizeIconKey(key), component])
);

/**
 * Get icon component from icon name string
 * @param {string} iconName - Name of the icon from backend
 * @returns {React.Component|null} - Icon component or null
 */
export function getMenuIcon(iconName) {
  if (!iconName || typeof iconName !== 'string') {
    return null;
  }
  
  const key = iconName.toLowerCase();
  const normalizedKey = normalizeIconKey(iconName);
  const IconComponent = iconMap[key] || normalizedIconMap[normalizedKey];
  
  if (!IconComponent) {
    console.warn(`[getMenuIcon] Icon not found for: "${iconName}" (key: "${key}")`);
  }
  
  return IconComponent || null;
}

export default getMenuIcon;
