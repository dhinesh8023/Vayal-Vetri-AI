import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingState } from './components/ui/StateViews';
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
const Assistant = lazy(() => import('./pages/Assistant').then((m) => ({ default: m.Assistant })));
const Marketplace = lazy(() =>
  import('./pages/Marketplace').then((m) => ({ default: m.Marketplace }))
);
const SmartFarming = lazy(() =>
  import('./pages/SmartFarming').then((m) => ({ default: m.SmartFarming }))
);
const Weather = lazy(() => import('./pages/Weather').then((m) => ({ default: m.Weather })));
const CropAnalytics = lazy(() =>
  import('./pages/CropAnalytics').then((m) => ({ default: m.CropAnalytics }))
);
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));
const FarmerServices = lazy(() =>
  import('./pages/FarmerServices').then((m) => ({ default: m.FarmerServices }))
);

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingState message="Loading VayalVetri AI..." />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route element={<AppLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/smart-farming" element={<SmartFarming />} />
                <Route path="/farmer-services" element={<FarmerServices />} />
                <Route path="/weather" element={<Weather />} />
                <Route path="/mandi" element={<SmartMandi />} />
                <Route path="/forecast" element={<PriceForecast />} />
                <Route path="/net-return" element={<NetReturnAI />} />
                <Route path="/analytics" element={<CropAnalytics />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/marketplace" element={<Marketplace />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['farmer', 'buyer', 'admin']}>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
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
