import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BiblePage } from './features/bible/BiblePage';
import { BmiPage } from './features/bmi/BmiPage';
import { CyclePage } from './features/cycle/CyclePage';
import { DietGuidePage } from './features/diet/DietGuidePage';
import { FastingPage } from './features/fasting/FastingPage';
import { EmergencyFundPage } from './features/finance/EmergencyFundPage';
import { FinanceGuidePage } from './features/finance/FinanceGuidePage';
import { GoldPage } from './features/finance/GoldPage';
import { SavingsSimulatorPage } from './features/finance/SavingsSimulatorPage';
import { ChildrenPage } from './features/parenting/ChildrenPage';
import { DevelopmentPage } from './features/parenting/DevelopmentPage';
import { GrowthPage } from './features/parenting/GrowthPage';
import { ImmunizationPage } from './features/parenting/ImmunizationPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ModulePickerPage } from './features/home/ModulePickerPage';
import { JournalHistoryPage } from './features/journal/JournalHistoryPage';
import { JournalTodayPage } from './features/journal/JournalTodayPage';
import { DiaryPage } from './features/diary/DiaryPage';
import { LookupPage } from './features/lookup/LookupPage';
import { MedicinePage } from './features/medicine/MedicinePage';
import { MealPlanPage } from './features/meal-plan/MealPlanPage';
import { DailyReadingsPage } from './features/readings/DailyReadingsPage';
import { PrayersPage } from './features/prayers/PrayersPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { RosaryPage } from './features/rosary/RosaryPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { WeightPage } from './features/weight/WeightPage';
import { WorkoutsPage } from './features/workouts/WorkoutsPage';
import { AppLayout } from './layout/AppLayout';
import { ConfirmProvider } from './shared/components/ConfirmProvider';
import { ToastProvider } from './shared/components/ToastProvider';
import { AppDataProvider } from './store/AppDataContext';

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
              <Route path="finance/guide" element={<FinanceGuidePage />} />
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
