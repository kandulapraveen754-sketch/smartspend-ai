import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { IntroSplash } from './components/ui/IntroSplash';
import { AppDataProvider } from './context/AppDataContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AssistantPage } from './pages/AssistantPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { ExploreProductsPage } from './pages/ExploreProductsPage';
import { PriceComparePage } from './pages/PriceComparePage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { SettingsPage } from './pages/SettingsPage';
import { ShoppingListPage } from './pages/ShoppingListPage';
import { UniversalSearchPage } from './pages/UniversalSearchPage';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const handleIntroComplete = useCallback(() => setShowIntro(false), []);

  return (
    <AppDataProvider>
      {showIntro && <IntroSplash onComplete={handleIntroComplete} />}
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/search" replace />} />
          <Route element={<AppLayout />}>
            <Route path="/search" element={<UniversalSearchPage />} />
            <Route path="/products" element={<ExploreProductsPage />} />
            <Route path="/product/:id" element={<ProductDetailsPage />} />
            <Route path="/compare" element={<PriceComparePage />} />
            <Route path="/shopping" element={<ShoppingListPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/search" replace />} />
        </Routes>
      </BrowserRouter>
    </AppDataProvider>
  );
}
