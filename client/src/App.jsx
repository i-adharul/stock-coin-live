import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import BaseLayout from "./layouts/BaseLayout";
import AuthLayout from "./layouts/AuthLayout";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import MarketsPage from "./pages/MarketsPage";
import WatchlistPage from "./pages/WatchlistPage";
import AssetDetailPage from "./pages/AssetDetailPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Until the landing page (E6-03). */}
        <Route path="/" element={<Navigate to="/markets" />} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<BaseLayout />}>
          <Route path="/markets" element={<MarketsPage />} />
          <Route path="/assets/:symbol" element={<AssetDetailPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
