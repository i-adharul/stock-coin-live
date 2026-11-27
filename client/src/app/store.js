import { configureStore } from "@reduxjs/toolkit";
import { assetReducer } from "../features/assetSlice";
import { watchlistReducer } from "../features/watchlistSlice";

export default configureStore({
  reducer: {
    asset: assetReducer,
    watchlist: watchlistReducer,
  },
});
