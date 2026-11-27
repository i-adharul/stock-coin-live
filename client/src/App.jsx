import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import BaseLayout from "./layouts/BaseLayout";
import MarketsPage from "./pages/MarketsPage";
import AssetDetailPage from "./pages/AssetDetailPage";
import LandingPage from "./pages/LandingPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<BaseLayout />}>
          <Route path="/markets" element={<MarketsPage />} />
          <Route path="/assets/:symbol" element={<AssetDetailPage />} />
        </Route>

        {/* Old addresses (/login, /register, /watchlist) and unknown ones go back to the landing page. */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
