import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ModulePickerPage } from './features/home/ModulePickerPage';
import { AppLayout } from './layout/AppLayout';
import { ConfirmProvider } from './shared/components/ConfirmProvider';
import { ToastProvider } from './shared/components/ToastProvider';
import { AppDataProvider } from './store/AppDataContext';
import { lazyPage } from './layout/lazyPage';

// Each page is its own chunk, loaded when first opened (the module picker loads with the app).
const BiblePage = lazyPage(() => import('./features/bible/BiblePage'), 'BiblePage');
const BmiPage = lazyPage(() => import('./features/bmi/BmiPage'), 'BmiPage');
const ChildrenPage = lazyPage(() => import('./features/parenting/ChildrenPage'), 'ChildrenPage');
const CyclePage = lazyPage(() => import('./features/cycle/CyclePage'), 'CyclePage');
const DailyReadingsPage = lazyPage(() => import('./features/readings/DailyReadingsPage'), 'DailyReadingsPage');
const DashboardPage = lazyPage(() => import('./features/dashboard/DashboardPage'), 'DashboardPage');
const DevelopmentPage = lazyPage(() => import('./features/parenting/DevelopmentPage'), 'DevelopmentPage');
const DiaryPage = lazyPage(() => import('./features/diary/DiaryPage'), 'DiaryPage');
const DietGuidePage = lazyPage(() => import('./features/diet/DietGuidePage'), 'DietGuidePage');
const EmergencyFundPage = lazyPage(() => import('./features/finance/EmergencyFundPage'), 'EmergencyFundPage');
const ElectricityPage = lazyPage(() => import('./features/home-electricity/ElectricityPage'), 'ElectricityPage');
const FastingPage = lazyPage(() => import('./features/fasting/FastingPage'), 'FastingPage');
const FinanceGuidePage = lazyPage(() => import('./features/finance/FinanceGuidePage'), 'FinanceGuidePage');
const GoldPage = lazyPage(() => import('./features/finance/GoldPage'), 'GoldPage');
const InvestPage = lazyPage(() => import('./features/finance/InvestPage'), 'InvestPage');
const GrowthPage = lazyPage(() => import('./features/parenting/GrowthPage'), 'GrowthPage');
const ImmunizationPage = lazyPage(() => import('./features/parenting/ImmunizationPage'), 'ImmunizationPage');
const JournalHistoryPage = lazyPage(() => import('./features/journal/JournalHistoryPage'), 'JournalHistoryPage');
const JournalTodayPage = lazyPage(() => import('./features/journal/JournalTodayPage'), 'JournalTodayPage');
const LookupPage = lazyPage(() => import('./features/lookup/LookupPage'), 'LookupPage');
const MealPlanPage = lazyPage(() => import('./features/meal-plan/MealPlanPage'), 'MealPlanPage');
const MedicinePage = lazyPage(() => import('./features/medicine/MedicinePage'), 'MedicinePage');
const PrayersPage = lazyPage(() => import('./features/prayers/PrayersPage'), 'PrayersPage');
const ProfilePage = lazyPage(() => import('./features/profile/ProfilePage'), 'ProfilePage');
const RosaryPage = lazyPage(() => import('./features/rosary/RosaryPage'), 'RosaryPage');
const SavingsSimulatorPage = lazyPage(() => import('./features/finance/SavingsSimulatorPage'), 'SavingsSimulatorPage');
const SettingsPage = lazyPage(() => import('./features/settings/SettingsPage'), 'SettingsPage');
const WeightPage = lazyPage(() => import('./features/weight/WeightPage'), 'WeightPage');
const WorkoutsPage = lazyPage(() => import('./features/workouts/WorkoutsPage'), 'WorkoutsPage');

// HashRouter keeps deep links working on GitHub Pages, which has no SPA fallback. Navigation updates synchronously
// (no React transition), so inputs whose value lives in the URL (search boxes) never lag behind typing.
export const App = () => (
  <AppDataProvider>
    <ToastProvider>
      <ConfirmProvider>
        <HashRouter useTransitions={false}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<ModulePickerPage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="diary" element={<DiaryPage />} />
              <Route path="lookup" element={<LookupPage />} />
              <Route path="meal-plan" element={<MealPlanPage />} />
              <Route path="workouts" element={<WorkoutsPage />} />
              <Route path="weight" element={<WeightPage />} />
              <Route path="medicine" element={<MedicinePage />} />
              <Route path="fasting" element={<FastingPage />} />
              <Route path="cycle" element={<CyclePage />} />
              <Route path="diet-guide" element={<DietGuidePage />} />
              <Route path="journal" element={<JournalTodayPage />} />
              <Route path="journal/history" element={<JournalHistoryPage />} />
              <Route path="children" element={<ChildrenPage />} />
              <Route path="development" element={<DevelopmentPage />} />
              <Route path="immunization" element={<ImmunizationPage />} />
              <Route path="growth" element={<GrowthPage />} />
              <Route path="bible" element={<BiblePage />} />
              <Route path="readings" element={<DailyReadingsPage />} />
              <Route path="prayers" element={<PrayersPage />} />
              <Route path="rosary" element={<RosaryPage />} />
              <Route path="finance" element={<SavingsSimulatorPage />} />
              <Route path="finance/emergency" element={<EmergencyFundPage />} />
              <Route path="finance/gold" element={<GoldPage />} />
              <Route path="finance/invest" element={<InvestPage />} />
              <Route path="finance/guide" element={<FinanceGuidePage />} />
              <Route path="home/electricity" element={<ElectricityPage />} />
              <Route path="bmi" element={<BmiPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </ConfirmProvider>
    </ToastProvider>
  </AppDataProvider>
);
