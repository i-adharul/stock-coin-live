import { configureStore } from "@reduxjs/toolkit";
import { assetReducer } from "../features/assetSlice";

export default configureStore({
  reducer: {
    asset: assetReducer,
  },
});
