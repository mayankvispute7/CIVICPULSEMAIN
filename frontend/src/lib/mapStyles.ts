import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";
import type { ClusterResponse } from "@/types/api";
import { getClusterRiskTier } from "./clusterMetrics";

export type MapStyleMode = "hybrid" | "streets" | "satellite";

export const MAPLIBRE_GLYPHS_URL =
  "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";

export const OPENFREEMAP_PLANET_URL = "https://tiles.openfreemap.org/planet";
export const OPENFREEMAP_LIBERTY_STYLE_URL =
  "https://tiles.openfreemap.org/styles/liberty";

export const ESRI_IMAGERY_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export const ESRI_ATTRIBUTION =
  "Imagery © Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP";

export const OSM_ATTRIBUTION =
  "Labels & Vectors © OpenFreeMap · OpenMapTiles · OpenStreetMap contributors";

// Shared OpenMapTiles multilingual name expression favoring English/Latin
const LABEL_NAME_EXPR: ExpressionSpecification = [
  "coalesce",
  ["get", "name:en"],
  ["get", "name:latin"],
  ["get", "name"],
];

/**
 * Build a MapLibre StyleSpecification for Hybrid (Esri Satellite + OpenFreeMap
 * transparent vector roads, boundaries, localities, road names, and POIs)
 * or Satellite-only mode. Streets mode loads OpenFreeMap Liberty directly.
 */
export function buildRasterOrHybridStyle(
  mode: "hybrid" | "satellite"
): StyleSpecification {
  const sources: StyleSpecification["sources"] = {
    "esri-satellite": {
      type: "raster",
      tiles: [ESRI_IMAGERY_TILES],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        mode === "hybrid"
          ? `${ESRI_ATTRIBUTION} | ${OSM_ATTRIBUTION}`
          : ESRI_ATTRIBUTION,
    },
  };

  const layers: StyleSpecification["layers"] = [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#0f172a" },
    },
    {
      id: "satellite-imagery",
      type: "raster",
      source: "esri-satellite",
      paint: {
        "raster-opacity": 1,
        "raster-saturation": mode === "hybrid" ? -0.08 : 0,
      },
    },
  ];

  if (mode === "hybrid") {
    sources["openmaptiles"] = {
      type: "vector",
      url: OPENFREEMAP_PLANET_URL,
      attribution: OSM_ATTRIBUTION,
    };

    layers.push(
      // Desaturated road casings so dual carriageways stay crisp over imagery
      {
        id: "hybrid-road-casing-major",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        minzoom: 10,
        filter: [
          "match",
          ["get", "class"],
          ["motorway", "trunk", "primary", "secondary"],
          true,
          false,
        ],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "rgba(15, 23, 42, 0.72)",
          "line-width": [
            "interpolate",
            ["exponential", 1.5],
            ["zoom"],
            10,
            1.8,
            14,
            5.5,
            18,
            14,
          ],
        },
      },
      {
        id: "hybrid-road-fill-major",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        minzoom: 10,
        filter: [
          "match",
          ["get", "class"],
          ["motorway", "trunk", "primary", "secondary"],
          true,
          false,
        ],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": [
            "interpolate",
            ["linear"],
            ["zoom"],
            10,
            "rgba(203, 213, 225, 0.45)",
            15,
            "rgba(226, 232, 240, 0.58)",
          ],
          "line-width": [
            "interpolate",
            ["exponential", 1.5],
            ["zoom"],
            10,
            1.0,
            14,
            3.4,
            18,
            10,
          ],
        },
      },
      {
        id: "hybrid-road-minor",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        minzoom: 13.5,
        filter: [
          "match",
          ["get", "class"],
          ["tertiary", "minor", "service"],
          true,
          false,
        ],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "rgba(226, 232, 240, 0.34)",
          "line-width": [
            "interpolate",
            ["exponential", 1.4],
            ["zoom"],
            13.5,
            0.8,
            17,
            3.2,
          ],
        },
      },
      // Administrative / municipal boundaries only where OSM has reliable boundary geometry
      {
        id: "hybrid-admin-boundaries",
        type: "line",
        source: "openmaptiles",
        "source-layer": "boundary",
        minzoom: 9,
        filter: [
          "all",
          [">=", ["get", "admin_level"], 4],
          ["!=", ["get", "maritime"], 1],
          ["!=", ["get", "disputed"], 1],
        ],
        paint: {
          "line-color": "rgba(248, 250, 252, 0.55)",
          "line-dasharray": [3, 2],
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            9,
            0.8,
            14,
            1.6,
          ],
        },
      },
      // Waterway & waterbody labels (italic light-cyan tint with dark halo)
      {
        id: "hybrid-waterway-label",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "waterway",
        minzoom: 12,
        layout: {
          "symbol-placement": "line",
          "symbol-spacing": 320,
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Italic"],
          "text-size": 11.5,
          "text-letter-spacing": 0.12,
        },
        paint: {
          "text-color": "#BAE6FD",
          "text-halo-color": "rgba(15, 23, 42, 0.85)",
          "text-halo-width": 1.3,
        },
      },
      {
        id: "hybrid-water-label",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "water_name",
        minzoom: 11,
        layout: {
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Italic"],
          "text-size": 12,
          "text-max-width": 7,
        },
        paint: {
          "text-color": "#BAE6FD",
          "text-halo-color": "rgba(15, 23, 42, 0.85)",
          "text-halo-width": 1.3,
        },
      },
      // Minor street names (zoom 14.2+)
      {
        id: "hybrid-road-label-minor",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "transportation_name",
        minzoom: 14.2,
        filter: [
          "match",
          ["get", "class"],
          ["minor", "service", "track"],
          true,
          false,
        ],
        layout: {
          "symbol-placement": "line",
          "symbol-spacing": 280,
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 14, 10.5, 17, 12.5],
          "text-padding": 4,
          "text-max-angle": 30,
        },
        paint: {
          "text-color": "#F1F5F9",
          "text-halo-color": "rgba(15, 23, 42, 0.9)",
          "text-halo-width": 1.4,
        },
      },
      // Major arterial road & highway names (zoom 11.5+)
      {
        id: "hybrid-road-label-major",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "transportation_name",
        minzoom: 11.5,
        filter: [
          "match",
          ["get", "class"],
          ["motorway", "trunk", "primary", "secondary", "tertiary"],
          true,
          false,
        ],
        layout: {
          "symbol-placement": "line",
          "symbol-spacing": 260,
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 11.5, 11, 16, 13.5],
          "text-padding": 6,
          "text-max-angle": 30,
        },
        paint: {
          "text-color": "#FFFFFF",
          "text-halo-color": "rgba(15, 23, 42, 0.92)",
          "text-halo-width": 1.6,
        },
      },
      // Landmarks, transit hubs, civic POIs (zoom 13.5+)
      {
        id: "hybrid-poi-landmarks",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "poi",
        minzoom: 13.5,
        filter: [
          "all",
          ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false],
          [
            "any",
            ["match", ["get", "class"], ["rail", "bus", "hospital", "college", "university", "park", "stadium", "town_hall"], true, false],
            ["<=", ["get", "rank"], 12],
          ],
        ],
        layout: {
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 13.5, 10.5, 17, 12],
          "text-max-width": 8,
          "text-padding": 6,
          "text-optional": true,
        },
        paint: {
          "text-color": "#FEF3C7",
          "text-halo-color": "rgba(15, 23, 42, 0.9)",
          "text-halo-width": 1.4,
        },
      },
      // Neighbourhoods, suburbs, quarters, localities (zoom 10.8+)
      {
        id: "hybrid-place-locality",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        minzoom: 10.8,
        filter: [
          "!",
          [
            "match",
            ["get", "class"],
            ["city", "continent", "country", "state", "town", "village"],
            true,
            false,
          ],
        ],
        layout: {
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11.5, 14, 14, 17, 15],
          "text-max-width": 8,
          "text-padding": 8,
        },
        paint: {
          "text-color": "#FFFFFF",
          "text-halo-color": "rgba(15, 23, 42, 0.9)",
          "text-halo-width": 1.6,
        },
      },
      // Towns & villages (zoom 9+)
      {
        id: "hybrid-place-town-village",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        minzoom: 9,
        filter: ["match", ["get", "class"], ["town", "village"], true, false],
        layout: {
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 9, 12, 14, 15.5],
          "text-max-width": 8,
          "text-padding": 10,
        },
        paint: {
          "text-color": "#FFFFFF",
          "text-halo-color": "rgba(15, 23, 42, 0.92)",
          "text-halo-width": 1.7,
        },
      },
      // City labels (zoom 4+)
      {
        id: "hybrid-place-city",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        minzoom: 4,
        filter: ["==", ["get", "class"], "city"],
        layout: {
          "text-field": LABEL_NAME_EXPR,
          "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 6, 14, 12, 18, 15, 21],
          "text-max-width": 8,
          "text-padding": 12,
        },
        paint: {
          "text-color": "#FFFFFF",
          "text-halo-color": "rgba(15, 23, 42, 0.94)",
          "text-halo-width": 2.0,
        },
      }
    );
  }

  return {
    version: 8,
    name: mode === "hybrid" ? "Civic Pulse Hybrid" : "Civic Pulse Satellite",
    glyphs: MAPLIBRE_GLYPHS_URL,
    sources,
    layers,
  };
}

/**
 * Convert API clusters into GeoJSON FeatureCollection for MapLibre rendering.
 */
export function clustersToGeoJson(
  clusters: ClusterResponse[],
  selectedClusterId: string | null
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: GeoJSON.Feature<GeoJSON.Point>[] = [];

  for (const c of clusters) {
    if (typeof c.centroid_lat !== "number" || typeof c.centroid_lon !== "number") {
      continue;
    }
    const riskTier = getClusterRiskTier(c);
    features.push({
      type: "Feature",
      id: c.cluster_id,
      geometry: {
        type: "Point",
        coordinates: [c.centroid_lon, c.centroid_lat],
      },
      properties: {
        cluster_id: c.cluster_id,
        title: c.title,
        complaint_count: c.complaint_count,
        confidence: c.confidence,
        confidence_pct: Math.round(c.confidence * 100),
        risk_tier: riskTier,
        selected: selectedClusterId === c.cluster_id ? 1 : 0,
      },
    });
  }

  return {
    type: "FeatureCollection",
    features,
  };
}
