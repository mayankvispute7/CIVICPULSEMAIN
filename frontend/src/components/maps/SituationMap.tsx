"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Map as MapLibreMap,
  Marker,
  Popup,
  LngLatBounds,
  NavigationControl,
  ScaleControl,
  AttributionControl,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import Link from "next/link";
import {
  Search,
  RotateCcw,
  Layers,
  MapPin,
  ArrowUpRight,
  X,
  Loader2,
} from "lucide-react";
import type { ClusterResponse } from "@/types/api";
import {
  MapStyleMode,
  OPENFREEMAP_LIBERTY_STYLE_URL,
  buildRasterOrHybridStyle,
  clustersToGeoJson,
} from "@/lib/mapStyles";
import { getClusterRiskTier } from "@/lib/clusterMetrics";

interface SituationMapProps {
  clusters: ClusterResponse[];
  isLoadingClusters: boolean;
  selectedClusterId: string | null;
  onSelectCluster: (clusterId: string | null) => void;
  resetSignal: number;
}

interface SearchResultItem {
  id: string;
  kind: "cluster" | "place";
  label: string;
  subtitle: string;
  lat: number;
  lon: number;
  clusterId?: string;
}

const DEFAULT_CENTER: [number, number] = [73.8567, 18.5204]; // Pune [lon, lat]
const DEFAULT_ZOOM = 11.4;
const CLUSTER_SOURCE_ID = "civic-clusters";

const STYLE_MODES: { id: MapStyleMode; label: string }[] = [
  { id: "hybrid", label: "Hybrid" },
  { id: "streets", label: "Streets" },
  { id: "satellite", label: "Satellite" },
];

export default function SituationMap({
  clusters,
  isLoadingClusters,
  selectedClusterId,
  onSelectCluster,
  resetSignal,
}: SituationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const hoverPopupRef = useRef<Popup | null>(null);
  const placePinRef = useRef<Marker | null>(null);
  const hasFittedInitialRef = useRef(false);

  // Keep latest props in refs for MapLibre event handlers
  const clustersRef = useRef<ClusterResponse[]>(clusters);
  const selectedIdRef = useRef<string | null>(selectedClusterId);
  const onSelectRef = useRef(onSelectCluster);
  useEffect(() => {
    clustersRef.current = clusters;
    selectedIdRef.current = selectedClusterId;
    onSelectRef.current = onSelectCluster;
  }, [clusters, selectedClusterId, onSelectCluster]);

  const [styleMode, setStyleMode] = useState<MapStyleMode>("hybrid");
  const [mapReady, setMapReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [placeResults, setPlaceResults] = useState<SearchResultItem[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const selectedCluster = useMemo(
    () => clusters.find((c) => c.cluster_id === selectedClusterId) || null,
    [clusters, selectedClusterId]
  );

  // Local instant cluster matches for search
  const localClusterMatches = useMemo<SearchResultItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return clusters
      .filter(
        (c) =>
          typeof c.centroid_lat === "number" &&
          typeof c.centroid_lon === "number" &&
          (c.title.toLowerCase().includes(q) ||
            c.cluster_id.toLowerCase().includes(q) ||
            c.categories?.some((cat) => String(cat).toLowerCase().includes(q)))
      )
      .slice(0, 4)
      .map((c) => ({
        id: `cluster-${c.cluster_id}`,
        kind: "cluster",
        label: c.title,
        subtitle: `${c.complaint_count} complaints · ${Math.round(c.confidence * 100)}% confidence`,
        lat: c.centroid_lat!,
        lon: c.centroid_lon!,
        clusterId: c.cluster_id,
      }));
  }, [clusters, searchQuery]);

  const combinedSearchResults = useMemo(
    () => [...localClusterMatches, ...placeResults],
    [localClusterMatches, placeResults]
  );

  // Fit bounds helper for overview reset
  const fitOverviewBounds = useCallback((map: MapLibreMap, animate = true) => {
    const valid = clustersRef.current.filter(
      (c) => typeof c.centroid_lat === "number" && typeof c.centroid_lon === "number"
    );
    if (valid.length === 0) {
      map.flyTo({
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        duration: animate ? 850 : 0,
        essential: true,
      });
      return;
    }
    const bounds = new LngLatBounds();
    for (const c of valid) {
      bounds.extend([c.centroid_lon!, c.centroid_lat!]);
    }
    map.fitBounds(bounds, {
      padding: { top: 72, bottom: 72, left: 64, right: 64 },
      maxZoom: 14,
      duration: animate ? 900 : 0,
    });
  }, []);

  // Inject or refresh GeoJSON cluster layers in proper cartographic order
  const syncClusterLayers = useCallback((map: MapLibreMap) => {
    const geojson = clustersToGeoJson(clustersRef.current, selectedIdRef.current);

    const existingSource = map.getSource(CLUSTER_SOURCE_ID) as
      | GeoJSONSource
      | undefined;

    if (existingSource) {
      existingSource.setData(geojson);
      return;
    }

    map.addSource(CLUSTER_SOURCE_ID, {
      type: "geojson",
      data: geojson,
    });

    // Cartographic rule: insert data layers below the first symbol layer so basemap labels stay legible
    const firstSymbolLayerId = map
      .getStyle()
      ?.layers?.find((layer) => layer.type === "symbol")?.id;

    // 1. Selected cluster crisp outer highlight halo
    map.addLayer(
      {
        id: "clusters-selected-halo",
        type: "circle",
        source: CLUSTER_SOURCE_ID,
        filter: ["==", ["get", "selected"], 1],
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "complaint_count"],
            1,
            18,
            25,
            24,
            100,
            29,
            260,
            34,
          ],
          "circle-color": "rgba(29, 78, 216, 0.22)",
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 2.5,
        },
      },
      firstSymbolLayerId
    );

    // 2. Main cluster markers colored by risk tier & scaled by complaint volume
    map.addLayer(
      {
        id: "clusters-circle",
        type: "circle",
        source: CLUSTER_SOURCE_ID,
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "selected"], 1],
            [
              "interpolate",
              ["linear"],
              ["get", "complaint_count"],
              1,
              11,
              25,
              16,
              100,
              21,
              260,
              26,
            ],
            [
              "interpolate",
              ["linear"],
              ["get", "complaint_count"],
              1,
              6.5,
              25,
              11,
              100,
              16,
              260,
              21,
            ],
          ],
          "circle-color": [
            "case",
            ["==", ["get", "selected"], 1],
            "#1D4ED8",
            ["==", ["get", "risk_tier"], "high"],
            "#DC2626",
            ["==", ["get", "risk_tier"], "elevated"],
            "#D97706",
            "#2563EB",
          ],
          "circle-opacity": ["case", ["==", ["get", "selected"], 1], 0.96, 0.84],
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": ["case", ["==", ["get", "selected"], 1], 2.5, 1.5],
        },
      },
      firstSymbolLayerId
    );

    // 3. Complaint count label inside larger/selected markers
    map.addLayer(
      {
        id: "clusters-count-label",
        type: "symbol",
        source: CLUSTER_SOURCE_ID,
        filter: [
          "any",
          ["==", ["get", "selected"], 1],
          [">=", ["get", "complaint_count"], 18],
        ],
        layout: {
          "text-field": ["to-string", ["get", "complaint_count"]],
          "text-font": ["Noto Sans Bold"],
          "text-size": 10.5,
          "text-allow-overlap": true,
        },
        paint: {
          "text-color": "#FFFFFF",
          "text-halo-color": "rgba(15, 23, 42, 0.7)",
          "text-halo-width": 1,
        },
      },
      firstSymbolLayerId
    );
  }, []);

  // Initialize MapLibre instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    setWorkerUrl("/workers/maplibre-gl-worker.mjs");

    const map = new MapLibreMap({
      container: containerRef.current,
      style: buildRasterOrHybridStyle("hybrid"),
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      attributionControl: false,
      pitchWithRotate: false,
    });

    map.addControl(
      new NavigationControl({ showCompass: true, visualizePitch: false }),
      "bottom-right"
    );
    map.addControl(new ScaleControl({ unit: "metric" }), "bottom-right");
    map.addControl(
      new AttributionControl({ compact: true }),
      "bottom-left"
    );

    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
      maxWidth: "260px",
    });
    hoverPopupRef.current = popup;

    const handleStyleLoad = () => {
      syncClusterLayers(map);
      setMapReady(true);
    };

    map.on("style.load", handleStyleLoad);

    map.on("mouseenter", "clusters-circle", (e) => {
      map.getCanvas().style.cursor = "pointer";
      const feature = e.features?.[0];
      if (!feature || feature.geometry.type !== "Point") return;
      const props = feature.properties || {};
      const coords = feature.geometry.coordinates as [number, number];

      const wrapper = document.createElement("div");
      wrapper.className = "text-xs text-[#111827] space-y-0.5 p-0.5";

      const titleEl = document.createElement("div");
      titleEl.className = "font-semibold leading-snug text-[#111827]";
      titleEl.textContent = String(props.title || "Failure Cluster");

      const metaEl = document.createElement("div");
      metaEl.className = "text-[11px] text-[#4B5563] font-mono";
      metaEl.textContent = `${props.complaint_count} complaints · ${props.confidence_pct}% conf`;

      wrapper.appendChild(titleEl);
      wrapper.appendChild(metaEl);

      popup.setLngLat(coords).setDOMContent(wrapper).addTo(map);
    });

    map.on("mouseleave", "clusters-circle", () => {
      map.getCanvas().style.cursor = "";
      popup.remove();
    });

    map.on("click", "clusters-circle", (e) => {
      const feature = e.features?.[0];
      const clusterId = feature?.properties?.cluster_id;
      if (typeof clusterId === "string") {
        onSelectRef.current(clusterId);
      }
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.resize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      popup.remove();
      placePinRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [syncClusterLayers]);

  // Switch MapLibre style mode (Hybrid / Streets / Satellite)
  const handleStyleChange = (nextMode: MapStyleMode) => {
    if (nextMode === styleMode) return;
    setStyleMode(nextMode);
    const map = mapRef.current;
    if (!map) return;

    if (nextMode === "streets") {
      map.setStyle(OPENFREEMAP_LIBERTY_STYLE_URL);
    } else {
      map.setStyle(buildRasterOrHybridStyle(nextMode));
    }
  };

  // Sync GeoJSON data whenever clusters or selectedClusterId changes (without resetting camera)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncClusterLayers(map);

    if (!hasFittedInitialRef.current && clusters.length > 0) {
      hasFittedInitialRef.current = true;
      fitOverviewBounds(map, false);
    }
  }, [clusters, selectedClusterId, mapReady, syncClusterLayers, fitOverviewBounds]);

  // Smooth flyTo animation whenever a cluster is selected
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedClusterId) return;

    const target = clusters.find((c) => c.cluster_id === selectedClusterId);
    if (
      !target ||
      typeof target.centroid_lat !== "number" ||
      typeof target.centroid_lon !== "number"
    ) {
      return;
    }

    placePinRef.current?.remove();
    placePinRef.current = null;

    map.flyTo({
      center: [target.centroid_lon, target.centroid_lat],
      zoom: 15.2,
      speed: 1.15,
      curve: 1.35,
      essential: true,
    });
  }, [selectedClusterId, clusters]);

  // React to external overview reset triggers (e.g., from Cluster Explorer Reset button)
  useEffect(() => {
    if (resetSignal === 0) return;
    placePinRef.current?.remove();
    placePinRef.current = null;
    if (mapRef.current) {
      fitOverviewBounds(mapRef.current, true);
    }
  }, [resetSignal, fitOverviewBounds]);

  // Close search dropdown when clicking outside
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Debounced Nominatim geocoding for localities, roads, and landmarks
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearchingPlaces(true);
      try {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set(
          "q",
          q.toLowerCase().includes("pune") ? q : `${q}, Pune`
        );
        url.searchParams.set("viewbox", "73.68,18.68,74.02,18.40");
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("limit", "5");
        url.searchParams.set("addressdetails", "1");

        const res = await fetch(url.toString(), {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error("Geocode lookup failed");
        const items = (await res.json()) as Array<{
          place_id: number;
          display_name: string;
          name?: string;
          type?: string;
          lat: string;
          lon: string;
        }>;

        setPlaceResults(
          items.map((item) => {
            const parts = item.display_name.split(",").map((s) => s.trim());
            const primary = item.name || parts[0] || q;
            const context = parts.slice(1, 4).join(", ");
            return {
              id: `place-${item.place_id}`,
              kind: "place",
              label: primary,
              subtitle: context || (item.type ? item.type.replace(/_/g, " ") : "Location"),
              lat: Number(item.lat),
              lon: Number(item.lon),
            };
          })
        );
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setPlaceResults([]);
        }
      } finally {
        setIsSearchingPlaces(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const handleSelectSearchResult = (item: SearchResultItem) => {
    const map = mapRef.current;
    setSearchOpen(false);
    setSearchQuery(item.label);

    if (item.kind === "cluster" && item.clusterId) {
      onSelectCluster(item.clusterId);
      return;
    }

    if (!map) return;
    onSelectCluster(null);
    placePinRef.current?.remove();
    const pin = new Marker({ color: "#1D4ED8" })
      .setLngLat([item.lon, item.lat])
      .addTo(map);
    placePinRef.current = pin;

    map.flyTo({
      center: [item.lon, item.lat],
      zoom: 15.0,
      speed: 1.15,
      curve: 1.35,
      essential: true,
    });
  };

  const handleResetOverview = () => {
    onSelectCluster(null);
    placePinRef.current?.remove();
    placePinRef.current = null;
    if (mapRef.current) {
      fitOverviewBounds(mapRef.current, true);
    }
  };

  const selectedRisk = selectedCluster ? getClusterRiskTier(selectedCluster) : null;

  return (
    <div className="relative w-full h-full bg-[#0F172A] overflow-hidden">
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Top-Left: Locality, Road, Landmark & Cluster Search */}
      <div
        ref={searchBoxRef}
        className="absolute top-3.5 left-3.5 right-3.5 sm:right-auto sm:w-[340px] z-10"
      >
        <div className="relative">
          <label htmlFor="situation-map-search" className="sr-only">
            Search localities, roads, landmarks, or clusters
          </label>
          <div className="flex items-center rounded-xl border border-[#DDE2DA] bg-white/96 backdrop-blur-md shadow-md focus-within:ring-2 focus-within:ring-[#1D4ED8]">
            <Search
              className="ml-3 h-4 w-4 text-[#64748B] shrink-0"
              aria-hidden="true"
            />
            <input
              id="situation-map-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                setSearchOpen(true);
                if (next.trim().length < 2) {
                  setPlaceResults([]);
                  setIsSearchingPlaces(false);
                }
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSearchOpen(false);
                }
              }}
              placeholder="Search road, locality, landmark, or cluster…"
              autoComplete="off"
              className="w-full bg-transparent px-2.5 py-2.5 text-xs sm:text-sm text-[#111827] placeholder:text-[#64748B] focus:outline-none"
            />
            {isSearchingPlaces && (
              <Loader2
                className="mr-2.5 h-3.5 w-3.5 animate-spin text-[#1D4ED8] shrink-0"
                aria-hidden="true"
              />
            )}
            {searchQuery && !isSearchingPlaces && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery("");
                  setPlaceResults([]);
                  setSearchOpen(false);
                }}
                className="mr-2 rounded-md p-1 text-[#64748B] hover:text-[#111827] hover:bg-[#F6F7F4]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="mt-1.5 rounded-xl border border-[#DDE2DA] bg-white/98 shadow-xl overflow-hidden max-h-72 overflow-y-auto cp-scrollbar">
              {combinedSearchResults.length === 0 && !isSearchingPlaces ? (
                <div className="px-3.5 py-3 text-xs text-[#64748B]">
                  No matching localities, roads, or clusters found.
                </div>
              ) : (
                <ul role="listbox" aria-label="Search suggestions" className="divide-y divide-[#EEF1EC]">
                  {combinedSearchResults.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSearchResult(item)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#F6F7F4] transition-colors flex items-start gap-2.5"
                      >
                        <MapPin
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            item.kind === "cluster" ? "text-[#DC2626]" : "text-[#1D4ED8]"
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#111827] truncate">
                              {item.label}
                            </span>
                            <span className="text-[10px] font-medium uppercase tracking-wider text-[#64748B] shrink-0">
                              {item.kind === "cluster" ? "Cluster" : "Place"}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Map Style Switcher (Hybrid / Streets / Satellite) & Overview Reset */}
      <div className="absolute top-16 sm:top-3.5 right-3.5 z-10 flex items-center gap-2">
        <div
          role="group"
          aria-label="Map style selector"
          className="inline-flex items-center rounded-xl border border-[#DDE2DA] bg-white/96 p-1 shadow-md backdrop-blur-md"
        >
          <Layers className="mx-1.5 h-3.5 w-3.5 text-[#64748B] hidden sm:block" aria-hidden="true" />
          {STYLE_MODES.map((mode) => {
            const active = styleMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleStyleChange(mode.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#111827] text-white shadow-xs"
                    : "text-[#4B5563] hover:text-[#111827] hover:bg-[#F6F7F4]"
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleResetOverview}
          title="Reset camera to city overview"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE2DA] bg-white/96 px-3 py-2 text-xs font-semibold text-[#111827] shadow-md hover:bg-[#F6F7F4] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#4B5563]" aria-hidden="true" />
          <span className="hidden sm:inline">Reset View</span>
        </button>
      </div>

      {/* Loading Indicator */}
      {(isLoadingClusters || !mapReady) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#DDE2DA] bg-white/95 px-3.5 py-1.5 text-xs font-medium text-[#111827] shadow-md">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            Loading geospatial layers…
          </div>
        </div>
      )}

      {/* Selected Cluster Detail Overlay */}
      {selectedCluster && (
        <aside
          aria-label="Selected failure cluster details"
          className="absolute left-3.5 bottom-10 sm:bottom-11 z-10 w-[calc(100%-28px)] sm:w-[360px] rounded-2xl border border-[#DDE2DA] bg-white/98 p-4 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF4FF] px-2 py-0.5 rounded-md">
                #{selectedCluster.cluster_id.slice(0, 8).toUpperCase()}
              </span>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                  selectedRisk === "high"
                    ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                    : selectedRisk === "elevated"
                    ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                    : "bg-[#EFF4FF] text-[#1D4ED8] border-[#BFDBFE]"
                }`}
              >
                {selectedRisk === "high"
                  ? "High Risk"
                  : selectedRisk === "elevated"
                  ? "Elevated"
                  : "Standard"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleResetOverview}
              aria-label="Close cluster selection and reset map view"
              className="rounded-lg p-1 text-[#64748B] hover:text-[#111827] hover:bg-[#F6F7F4] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <h3 className="mt-2 text-sm font-bold text-[#111827] leading-snug">
            {selectedCluster.title}
          </h3>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#EEF1EC] bg-[#F6F7F4] p-2.5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Complaints
              </div>
              <div className="text-base font-bold text-[#111827] tabular-nums">
                {selectedCluster.complaint_count}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Confidence
              </div>
              <div className="text-base font-bold text-[#0F766E] tabular-nums">
                {Math.round(selectedCluster.confidence * 100)}%
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Episodes
              </div>
              <div className="text-base font-bold text-[#111827] tabular-nums">
                {selectedCluster.incident_count}
              </div>
            </div>
          </div>

          {selectedCluster.cluster_rationale && (
            <p className="mt-2.5 text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
              {selectedCluster.cluster_rationale}
            </p>
          )}

          <div className="mt-3.5 flex items-center gap-2">
            <Link
              href={`/cases/${selectedCluster.cluster_id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
            >
              Open Failure Case
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleResetOverview}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDE2DA] bg-white hover:bg-[#F6F7F4] px-3 py-2 text-xs font-semibold text-[#374151] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Overview
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
