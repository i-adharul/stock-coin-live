import { createSlice } from "@reduxjs/toolkit";
import http from "../helpers/http";
import { showError } from "../helpers/alert";

const initialState = {
  data: [],
  loaded: false,
  busy: [], // assetIds with a request in progress, so a star cannot send twice
};

export const watchlistSlice = createSlice({
  name: "watchlist",
  initialState,
  reducers: {
    fetchSuccess: (state, action) => {
      state.data = action.payload;
      state.loaded = true;
    },
    setBusy: (state, action) => {
      state.busy.push(action.payload);
    },
    clearBusy: (state, action) => {
      state.busy = state.busy.filter((id) => id !== action.payload);
    },
    removeItem: (state, action) => {
      state.data = state.data.filter((el) => el.AssetId !== action.payload);
    },
    restoreItem: (state, action) => {
      state.data.push(action.payload);
      state.data.sort((a, b) => a.id - b.id);
    },
    // Socket.IO "prices" event, same idea as the Markets page.
    applyPrices: (state, action) => {
      action.payload.forEach((item) => {
        const el = state.data.find((row) => row.Asset.symbol === item.symbol);
        if (!el) return;
        if (el.Asset.price != null && item.price !== el.Asset.price) {
          el.flash = item.price > el.Asset.price ? "up" : "down";
        }
        el.Asset.price = item.price;
        el.Asset.changePercent = item.changePercent;
      });
    },
  },
});

export const { fetchSuccess, setBusy, clearBusy, removeItem, restoreItem, applyPrices } = watchlistSlice.actions;

export const fetchWatchlist = () => async (dispatch) => {
  try {
    const { data } = await http.get("/watchlist");
    dispatch(fetchSuccess(data));
  } catch (err) {
    showError(err);
  }
};

export const addToWatchlist = (assetId) => async (dispatch) => {
  try {
    dispatch(setBusy(assetId));
    await http.post("/watchlist", { assetId });
    await dispatch(fetchWatchlist());
  } catch (err) {
    showError(err);
    // Refused by the server (for example added in another tab): reload, so the star shows the real state.
    if (err.response) dispatch(fetchWatchlist());
  } finally {
    dispatch(clearBusy(assetId));
  }
};

// The row disappears at once; if the server refuses, it comes back with an error toast.
export const removeFromWatchlist = (assetId) => async (dispatch, getState) => {
  const item = getState().watchlist.data.find((el) => el.AssetId === assetId);
  try {
    dispatch(setBusy(assetId));
    dispatch(removeItem(assetId));
    await http.delete(`/watchlist/${assetId}`);
  } catch (err) {
    // 404 means it is already gone (for example removed in another tab), so the row stays away.
    if (item && err.response?.status !== 404) dispatch(restoreItem(item));
    showError(err);
  } finally {
    dispatch(clearBusy(assetId));
  }
};

export const watchlistReducer = watchlistSlice.reducer;
