import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  data: [],
  loading: false,
  error: "",
};

export const assetSlice = createSlice({
  name: "asset",
  initialState,
  reducers: {},
});

export const assetReducer = assetSlice.reducer;
