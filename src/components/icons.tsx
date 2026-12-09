import {
  Accessibility,
  Archive,
  Ban,
  CheckCheck,
  CircleHelp,
  Info,
  Signpost,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  GripVertical,
  Package,
  Pencil,
  Share2,
  Trash2,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  BellRing,
  BookLock,
  Building2,
  Bus,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Handshake,
  ClipboardCheck,
  ClipboardList,
  Download,
  Ellipsis,
  ListFilter,
  HardDrive,
  Image as ImageGlyph,
  Medal,
  Star,
  Clock,
  FileText,
  Flag,
  Globe,
  House,
  Inbox,
  Landmark,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  TriangleAlert,
  Trophy,
  User,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";

/**
 * Line icons of the interface (wave 14): every name maps to a Lucide icon,
 * drawn at 18 px with a 1.75 stroke. Icons are decorative (aria-hidden): the
 * surrounding link or button carries the accessible name. The names of the
 * earlier hand-drawn set are kept so existing calls keep working.
 */
const icons = {
  /** G10: « Aide », the how-to sheet of a page. */
  help: CircleHelp,
  /** 05/12/2026: « (i) », a short explanation next to a word (InfoTip). */
  info: Info,
  /** 05/12/2026: « Visite guidée de cette page », the guided tour of a page. */
  tour: Signpost,
  /** Wave 17 (J2): « Tout présent » and « Non pointé ». */
  checkAll: CheckCheck,
  ban: Ban,
  home: House,
  user: User,
  userRound: UserRound,
  players: Users,
  team: UsersRound,
  userPlus: UserPlus,
  whistle: Flag,
  club: Building2,
  funding: Wallet,
  calendar: CalendarDays,
  attendance: ClipboardCheck,
  chart: ChartColumn,
  document: FileText,
  dues: Receipt,
  inbox: Inbox,
  message: MessageSquare,
  bell: Bell,
  bellRing: BellRing,
  sun: Sun,
  moon: Moon,
  menu: Menu,
  close: X,
  arrow: ArrowRight,
  back: ArrowLeft,
  check: Check,
  badgeCheck: BadgeCheck,
  alert: TriangleAlert,
  clock: Clock,
  wheelchair: Accessibility,
  settings: Settings,
  lock: Lock,
  shield: ShieldCheck,
  bookLock: BookLock,
  wrench: Wrench,
  search: Search,
  trophy: Trophy,
  bus: Bus,
  pin: MapPin,
  landmark: Landmark,
  megaphone: Megaphone,
  piggyBank: PiggyBank,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  chevronUp: ChevronUp,
  handshake: Handshake,
  globe: Globe,
  logOut: LogOut,
  plus: Plus,
  clipboardList: ClipboardList,
  ellipsis: Ellipsis,
  filter: ListFilter,
  download: Download,
  image: ImageGlyph,
  medal: Medal,
  star: Star,
  storage: HardDrive,
  archive: Archive,
  arrowDown: ArrowDown,
  arrowUp: ArrowUp,
  copy: Copy,
  eye: Eye,
  grip: GripVertical,
  share: Share2,
  trash: Trash2,
  /** 12/11/2026: a task's row: what to bring, and to change it. */
  package: Package,
  pencil: Pencil,
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof icons;
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const Glyph = icons[name];
  return (
    <Glyph
      aria-hidden="true"
      focusable="false"
      size={size}
      strokeWidth={1.75}
    />
  );
}

// Symbole de Parasport Manager (piste B « L'élan », choisie par Alex le
// 6 décembre 2026, docs/LOGO.md) : un anneau ouvert et un point qui s'en
// échappe. L'anneau suit la couleur du texte, ce qui le garde lisible en clair
// comme en sombre ; le point porte --logo-accent, la couleur de la plateforme.
// Les valeurs viennent de docs/logo/source/generer-logo.py : les changer là-bas.
export const logoMark = {
  ring: "M33.74 16.39A18 18 0 1 0 47.61 30.26",
  dot: { cx: 49.09, cy: 14.91, r: 7.5 },
};
/** Symbole de la plateforme, pour la marque de la barre latérale quand le club n'a pas de logo. */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="brand-mark"
    >
      <path
        d={logoMark.ring}
        fill="none"
        stroke="currentColor"
        strokeWidth={10}
        strokeLinecap="round"
      />
      <circle
        cx={logoMark.dot.cx}
        cy={logoMark.dot.cy}
        r={logoMark.dot.r}
        fill="var(--logo-accent)"
      />
    </svg>
  );
}
