import {
  Apple,
  Baby,
  BookHeart,
  BookMarked,
  BookOpenText,
  Calculator,
  CalendarDays,
  Feather,
  PenLine,
  CalendarHeart,
  Church,
  Coins,
  LifeBuoy,
  Lightbulb,
  PiggyBank,
  Wallet,
  Dumbbell,
  Flower2,
  HandHeart,
  HeartPulse,
  House,
  LayoutDashboard,
  NotebookPen,
  Pill,
  Ruler,
  Smile,
  Sparkles,
  Syringe,
  Scale,
  Stethoscope,
  Search,
  Settings,
  Target,
  Timer,
  TrendingUp,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

/** Also the `data-accent` value: each module has its own color (index.css). */
export type NavGroupId = 'fitness' | 'food' | 'health' | 'journal' | 'parenting' | 'spiritual' | 'finance' | 'home';

export interface NavGroup {
  id: NavGroupId;
  label: string;
  shortLabel: string;
  /** One line for the module picker. */
  description: string;
  icon: LucideIcon;
  /** The module's pages: phone bottom bar (keep ≤ 5) and desktop sidebar. The first one opens the module. */
  items: NavItem[];
}

/** The module picker (home). */
export const HOME_PATH = '/';

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'fitness',
    label: 'Fitness',
    shortLabel: 'Fitness',
    description: 'Daily overview, workouts, weight and goals',
    icon: HeartPulse,
    items: [
      { path: '/dashboard', label: 'Dashboard', shortLabel: 'Today', icon: LayoutDashboard },
      { path: '/workouts', label: 'Workouts', shortLabel: 'Workouts', icon: Dumbbell },
      { path: '/weight', label: 'Weight Log', shortLabel: 'Weight', icon: Scale },
      { path: '/profile', label: 'Profile & Goals', shortLabel: 'Goals', icon: Target },
      { path: '/bmi', label: 'BMI Calculator', shortLabel: 'BMI', icon: Calculator },
    ],
  },
  {
    id: 'food',
    label: 'Food & Diet',
    shortLabel: 'Food',
    description: 'Food diary, calories, meal plans, fasting and diet guides',
    icon: Apple,
    items: [
      { path: '/diary', label: 'Food Diary', shortLabel: 'Diary', icon: NotebookPen },
      { path: '/lookup', label: 'Calorie Lookup', shortLabel: 'Lookup', icon: Search },
      { path: '/meal-plan', label: 'Meal Planner', shortLabel: 'Meals', icon: UtensilsCrossed },
      { path: '/fasting', label: 'Fasting', shortLabel: 'Fasting', icon: Timer },
      { path: '/diet-guide', label: 'Diet Guide', shortLabel: 'Guide', icon: BookHeart },
    ],
  },
  {
    id: 'health',
    label: 'Health',
    shortLabel: 'Health',
    description: 'Period cycle and medicine guide',
    icon: Stethoscope,
    items: [
      { path: '/cycle', label: 'Cycle', shortLabel: 'Cycle', icon: CalendarHeart },
      { path: '/medicine', label: 'Medicine Guide', shortLabel: 'Medicine', icon: Pill },
    ],
  },
  {
    id: 'journal',
    label: 'Journal',
    shortLabel: 'Journal',
    description: 'Daily mood, reflection, period and commitments',
    icon: Feather,
    items: [
      { path: '/journal', label: 'Today', shortLabel: 'Today', icon: PenLine },
      { path: '/journal/history', label: 'Calendar & History', shortLabel: 'History', icon: CalendarDays },
    ],
  },
  {
    id: 'parenting',
    label: 'Parenting',
    shortLabel: 'Parenting',
    description: 'Children, development, vaccines and growth',
    icon: Baby,
    items: [
      { path: '/children', label: 'My Children', shortLabel: 'Children', icon: Smile },
      { path: '/development', label: 'Development', shortLabel: 'Growing', icon: Sparkles },
      { path: '/immunization', label: 'Vaccines & Meds', shortLabel: 'Vaccines', icon: Syringe },
      { path: '/growth', label: 'Growth', shortLabel: 'Growth', icon: Ruler },
    ],
  },
  {
    id: 'spiritual',
    label: 'Spiritual Guide',
    shortLabel: 'Spiritual',
    description: 'Bible, daily Mass readings, prayers and rosary',
    icon: Church,
    items: [
      { path: '/bible', label: 'Bible', shortLabel: 'Bible', icon: BookOpenText },
      { path: '/readings', label: 'Daily Readings', shortLabel: 'Readings', icon: BookMarked },
      { path: '/prayers', label: 'Prayers', shortLabel: 'Prayers', icon: HandHeart },
      { path: '/rosary', label: 'Rosary', shortLabel: 'Rosary', icon: Flower2 },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    shortLabel: 'Finance',
    description: 'Savings simulator, emergency fund, investing, gold and money guides',
    icon: Wallet,
    items: [
      { path: '/finance', label: 'Savings Simulator', shortLabel: 'Simulator', icon: PiggyBank },
      { path: '/finance/emergency', label: 'Emergency Fund', shortLabel: 'Emergency', icon: LifeBuoy },
      { path: '/finance/invest', label: 'Invest', shortLabel: 'Invest', icon: TrendingUp },
      { path: '/finance/gold', label: 'Gold', shortLabel: 'Gold', icon: Coins },
      { path: '/finance/guide', label: 'Finance Guide', shortLabel: 'Guide', icon: Lightbulb },
    ],
  },
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    description: 'Electricity cost per appliance and plug safety',
    icon: House,
    items: [{ path: '/home/electricity', label: 'Electricity', shortLabel: 'Electricity', icon: Zap }],
  },
];

export const SETTINGS_ITEM: NavItem = { path: '/settings', label: 'Data & Settings', shortLabel: 'Data', icon: Settings };

export const findGroupByPath = (path: string): NavGroup | undefined =>
  NAV_GROUPS.find((group) => group.items.some((item) => item.path === path || path.startsWith(`${item.path}/`)));

/** The nav entry (any group, or Settings) for a route path. */
export const findItemByPath = (path: string): NavItem | undefined =>
  path === SETTINGS_ITEM.path ? SETTINGS_ITEM : NAV_GROUPS.flatMap((group) => group.items).find((item) => item.path === path);
