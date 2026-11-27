import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { Navigate, Outlet } from "react-router";
import Navbar from "../components/Navbar";
import { fetchWatchlist } from "../features/watchlistSlice";

export default function BaseLayout() {
  const dispatch = useDispatch();
  const loggedIn = Boolean(localStorage.getItem("access_token"));

  // Loaded once for every page: the stars on Markets and Detail read it.
  useEffect(() => {
    if (loggedIn) dispatch(fetchWatchlist());
  }, [loggedIn, dispatch]);

  if (!loggedIn) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="min-h-screen bg-base-100">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
