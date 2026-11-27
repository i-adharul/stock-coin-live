import { createSlice } from "@reduxjs/toolkit";
import http from "../helpers/http";
import { errorMessage } from "../helpers/alert";

const initialState = {
  data: [],
  market: null,
  loading: false,
  error: "",
};

export const assetSlice = createSlice({
  name: "asset",
  initialState,
  reducers: {
    fetchPending: (state) => {
      state.loading = true;
      state.error = "";
    },
    fetchSuccess: (state, action) => {
      state.data = action.payload.assets;
      state.market = action.payload.market;
      state.loading = false;
    },
    fetchError: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    // Socket.IO "prices" event: only the assets whose price changed. "flash" tells the row which colour to blink.
    applyPrices: (state, action) => {
      action.payload.forEach((item) => {
        const asset = state.data.find((el) => el.symbol === item.symbol);
        if (!asset) return;
        if (asset.price != null && item.price !== asset.price) {
          asset.flash = item.price > asset.price ? "up" : "down";
        }
        Object.assign(asset, item);
      });
    },
  },
});

export const { fetchPending, fetchSuccess, fetchError, applyPrices } = assetSlice.actions;

export const fetchAssets = () => async (dispatch) => {
  try {
    dispatch(fetchPending());

    const { data } = await http.get("/assets");

    dispatch(fetchSuccess(data));
  } catch (err) {
    dispatch(fetchError(errorMessage(err)));
  }
};

export const assetReducer = assetSlice.reducer;
