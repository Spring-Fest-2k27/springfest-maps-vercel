import { create } from "zustand";

type Viewport = { zoom: number; center: { x: number; y: number } };
export type SelectedMapFeature = { id: string; name: string; layer: string; category?: string; verificationStatus?: string; center?: [number, number]; venueOptions?: Array<{ id: string; name: string }> };

type MapsState = {
  viewport: Viewport;
  selectedEventId: string | null;
  selectedVenueId: string | null;
  selectedMapFeature: SelectedMapFeature | null;
  activeCategories: string[];
  statusFilters: string[];
  searchQuery: string;
  timelineMinutes: number;
  timelineDate: string | null;
  timelineMode: "live" | "explore";
  scheduleSource: "sample" | "official";
  timelineCursor: string | null;
  playbackSpeed: number;
  isTimelinePlaying: boolean;
  isMobileSheetOpen: boolean;
  routeDestinationId: string | null;
  routeOrigin: [number, number] | null;
  routeGeoJson: { type: "Feature"; geometry: { type: "LineString"; coordinates: [number, number][] }; properties: Record<string, unknown> } | null;
  setViewport: (viewport: Partial<Viewport>) => void;
  setSelectedEvent: (id: string | null) => void;
  setSelectedVenue: (id: string | null) => void;
  setSelectedMapFeature: (feature: SelectedMapFeature | null) => void;
  toggleCategory: (category: string) => void;
  toggleStatus: (status: string) => void;
  setSearchQuery: (query: string) => void;
  setTimelineMinutes: (minutes: number) => void;
  setTimelineDate: (date: string | null) => void;
  setTimelineMode: (mode: "live" | "explore") => void;
  setScheduleSource: (source: "sample" | "official") => void;
  setTimelineCursor: (cursor: string | null) => void;
  setPlaybackSpeed: (speed: number) => void;
  toggleTimeline: () => void;
  setMobileSheet: (open: boolean) => void;
  setRouteDestination: (id: string | null) => void;
  setRouteOrigin: (origin: [number, number] | null) => void;
  setRouteGeoJson: (route: MapsState["routeGeoJson"]) => void;
};

export const useMapsStore = create<MapsState>((set) => ({
  viewport: { zoom: 1, center: { x: 50, y: 50 } },
  selectedEventId: null,
  selectedVenueId: null,
  selectedMapFeature: null,
  activeCategories: [],
  statusFilters: [],
  searchQuery: "",
  timelineMinutes: 9 * 60,
  timelineDate: null,
  timelineMode: "explore",
  scheduleSource: "sample",
  timelineCursor: null,
  playbackSpeed: 1,
  isTimelinePlaying: false,
  isMobileSheetOpen: true,
  routeDestinationId: null,
  routeOrigin: null,
  routeGeoJson: null,
  setViewport: (viewport) => set((state) => ({ viewport: { ...state.viewport, ...viewport } })),
  setSelectedEvent: (id) => set({ selectedEventId: id, selectedVenueId: null, selectedMapFeature: null, isMobileSheetOpen: Boolean(id) }),
  setSelectedVenue: (id) => set({ selectedVenueId: id, selectedEventId: null, selectedMapFeature: null, isMobileSheetOpen: Boolean(id) }),
  setSelectedMapFeature: (feature) => set({ selectedMapFeature: feature, selectedEventId: null, selectedVenueId: null, isMobileSheetOpen: Boolean(feature) }),
  toggleCategory: (category) => set((state) => ({ activeCategories: state.activeCategories.includes(category) ? state.activeCategories.filter((item) => item !== category) : [...state.activeCategories, category] })),
  toggleStatus: (status) => set((state) => ({ statusFilters: state.statusFilters.includes(status) ? state.statusFilters.filter((item) => item !== status) : [...state.statusFilters, status] })),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setTimelineMinutes: (minutes) => set({ timelineMinutes: minutes, isTimelinePlaying: false }),
  setTimelineDate: (date) => set({ timelineDate: date }),
  setTimelineMode: (mode) => set({ timelineMode: mode }),
  setScheduleSource: (source) => set({ scheduleSource: source, selectedEventId: null, selectedVenueId: null, isTimelinePlaying: false }),
  setTimelineCursor: (cursor) => set({ timelineCursor: cursor }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  toggleTimeline: () => set((state) => ({ isTimelinePlaying: !state.isTimelinePlaying })),
  setMobileSheet: (open) => set({ isMobileSheetOpen: open }),
  setRouteDestination: (id) => set({ routeDestinationId: id }),
  setRouteOrigin: (origin) => set({ routeOrigin: origin }),
  setRouteGeoJson: (route) => set({ routeGeoJson: route }),
}));
