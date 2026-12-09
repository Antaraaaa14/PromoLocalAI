import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ExperienceProvider } from './context/ExperienceContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CreatePromotionPage } from './pages/CreatePromotionPage';
import { PromotionLibraryPage } from './pages/PromotionLibraryPage';
import { BranchManagementPage } from './pages/BranchManagementPage';
import { OfferManagementPage } from './pages/OfferManagementPage';
import { ApprovalCenterPage } from './pages/ApprovalCenterPage';
import { ValidationHistoryPage } from './pages/ValidationHistoryPage';
import { SettingsPage } from './pages/SettingsPage';

function StartupIntro({ onDone }: { onDone: () => void }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 680);
    const doneTimer = setTimeout(onDone, 980);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#0E172C] flex flex-col items-center justify-center transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 animate-fade-up">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#536BFF]/30 to-[#223351] border border-[#8294FF]/45 flex items-center justify-center shadow-glow">
          <ShoppingBag className="w-7 h-7 text-[#8294FF]" />
        </div>
        <div className="text-center">
          <p className="font-display text-xl font-bold tracking-tight text-[#F1F4FF]">
            PromoLocal AI
          </p>
          <p className="text-xs text-[#8294FF] mt-1 tracking-wide">
            Localized Retail Promotion Platform
          </p>
        </div>
        <div className="w-40 h-1 rounded-full bg-[#1B2943] overflow-hidden mt-1">
          <div className="h-full w-full bg-gradient-to-r from-[#536BFF] to-[#8294FF] animate-splash-bar" />
        </div>
      </div>
    </div>
  );
}

function ProtectedApp() {
  const { user, loading } = useAuth();
  const [showIntro, setShowIntro] = useState(true);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="w-4 h-4 rounded-full border-2 border-terracotta border-t-transparent animate-spin" />
          Loading PromoLocal AI...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <>
      {showIntro && <StartupIntro onDone={() => setShowIntro(false)} />}
      <Layout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/create" element={<CreatePromotionPage />} />
          <Route path="/library" element={<PromotionLibraryPage />} />
          <Route path="/branches" element={<BranchManagementPage />} />
          <Route path="/offers" element={<OfferManagementPage />} />
          <Route path="/approvals" element={<ApprovalCenterPage />} />
          <Route path="/validations" element={<ValidationHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ExperienceProvider>
        <BrowserRouter>
          <ProtectedApp />
        </BrowserRouter>
      </ExperienceProvider>
    </AuthProvider>
  );
}
