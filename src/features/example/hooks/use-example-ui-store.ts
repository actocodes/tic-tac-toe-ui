"use client";

import { create } from "zustand";

interface ExampleUiState {
  isIdVisible: boolean;
  toggleIdVisibility: () => void;
}

/** Stores the example's client-only display preference. */
export const useExampleUiStore = create<ExampleUiState>((set) => ({
  isIdVisible: false,
  toggleIdVisibility: () => set((state) => ({ isIdVisible: !state.isIdVisible })),
}));
