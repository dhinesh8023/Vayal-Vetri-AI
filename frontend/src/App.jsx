import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { Home } from './pages/Home';

const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('./pages/Register').then((m) => ({ default: m.Register })));
const FarmerDashboard = lazy(() =>
  import('./pages/FarmerDashboard').then((m) => ({ default: m.FarmerDashboard }))
);
const BuyerDashboard = lazy(() =>
  import('./pages/BuyerDashboard').then((m) => ({ default: m.BuyerDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const SmartMandi = lazy(() =>
  import('./pages/SmartMandi').then((m) => ({ default: m.SmartMandi }))
);
const PriceForecast = lazy(() =>
  import('./pages/PriceForecast').then((m) => ({ default: m.PriceForecast }))
);
const NetReturnAI = lazy(() =>
  import('./pages/NetReturnAI').then((m) => ({ default: m.NetReturnAI }))
);
const Assistant = lazy(() =>
  import('./pages/Assistant').then((m) => ({ default: m.Assistant }))
);
const Marketplace = lazy(() =>
  import('./pages/Marketplace').then((m) => ({ default: m.Marketplace }))
);

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-stone-500">
      Loading page...
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route element={<AppLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/mandi" element={<SmartMandi />} />
                <Route path="/forecast" element={<PriceForecast />} />
                <Route path="/net-return" element={<NetReturnAI />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/marketplace" element={<Marketplace />} />
                <Route
                  path="/farmer"
                  element={
                    <ProtectedRoute allowedRoles={['farmer']}>
                      <FarmerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/buyer"
                  element={
                    <ProtectedRoute allowedRoles={['buyer']}>
                      <BuyerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
