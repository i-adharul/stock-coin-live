import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import BaseLayout from "./layouts/BaseLayout";
import LoginPage from "./pages/LoginPage";
import MarketsPage from "./pages/MarketsPage";
import WatchlistPage from "./pages/WatchlistPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Until the landing page (E6-03). */}
        <Route path="/" element={<Navigate to="/markets" />} />
        <Route path="/login" element={<LoginPage />} />

        <Route element={<BaseLayout />}>
          <Route path="/markets" element={<MarketsPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
