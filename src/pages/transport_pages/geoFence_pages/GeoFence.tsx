

// import React, { useEffect, useMemo, useState } from "react";
// import { MapContainer, TileLayer, Marker, Circle, Popup, useMap, useMapEvents, Polyline } from "react-leaflet";
// import L from "leaflet";
// import "leaflet/dist/leaflet.css";


// import {
//     useGetAllGeofences,
//     useCreateGeofence,
//     useUpdateGeofence,
//     useDeleteGeofence,
//     type IGeofence,
//     type GeofenceType,
//     type ICreateGeofencePayload,
//     type IUpdateGeofencePayload,
//     type GeofenceKind,
//     useGetAllGeofenceDropDown,
// } from "../../../api_services/transport_api/geoFenceApi";
// import { useAuthData } from "../../../hooks/useAuthData";
// import { Input, Label } from "../../../shared/ui/Input";
// import { Button } from "../../../shared/ui/Button";
// import { SideModal } from "../../../shared/ui/SideModal";
// import { SearchSelect } from "../../../shared/ui/SearchSelect";
// import { FlyToLocation, MapSearchBox } from "./MapSearchBox";

// /* ============================================================
//    Static config
//    ============================================================ */
// export const GEOFENCE_TYPES: GeofenceType[] = [
//     "School",
//     "Depot",
//     "Workshop",
//     "Fuel pump",
//     "Route stop",
//     "Approved halt (meal)",
//     "Home",
// ];

// export const TYPE_COLOR: Record<GeofenceType, string> = {
//     School: "#059669",
//     Depot: "#059669",
//     Workshop: "#0284C7",
//     "Fuel pump": "#0D9488",
//     "Route stop": "#4F46E5",
//     "Approved halt (meal)": "#D97706",
//     "Route corridor": "#7C3AED",
//     Home: "#DB2777",
// };

// export const TYPE_ICON: Record<GeofenceType, string> = {
//     School: "fa-school",
//     Depot: "fa-warehouse",
//     Workshop: "fa-screwdriver-wrench",
//     "Fuel pump": "fa-gas-pump",
//     "Route stop": "fa-bus",
//     "Approved halt (meal)": "fa-utensils",
//     "Route corridor": "fa-route",
//     Home: "fa-house",
// };

// const FALLBACK_CENTER: [number, number] = [13.0827, 80.2707]; // used only when no geofences exist yet

// function markerIcon(color: string) {
//     return L.divIcon({
//         className: "",
//         html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:3px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,.45)"></div>`,
//         iconSize: [16, 16],
//         iconAnchor: [8, 8],
//     });
// }

// // Fetches the real road path between two points (not a straight line)
// // using OSRM's public routing API. Returns [lat,lng] pairs along the road.
// async function fetchRoadSegment(a: [number, number], b: [number, number]): Promise<[number, number][]> {
//     const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
//     const res = await fetch(url);
//     const data = await res.json();
//     if (!data.routes?.[0]) return [a, b]; // fallback: straight line if routing fails
//     return data.routes[0].geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng] as [number, number]);
// }

// // Clicked points are waypoints (start, optional stops, end). This fetches
// // the real road between every consecutive pair and stitches them into one path.
// async function buildRoadRoute(waypoints: [number, number][]): Promise<[number, number][]> {
//     if (waypoints.length < 2) return waypoints;
//     let full: [number, number][] = [];
//     for (let i = 1; i < waypoints.length; i++) {
//         const seg = await fetchRoadSegment(waypoints[i - 1], waypoints[i]);
//         full = i === 1 ? seg : [...full, ...seg.slice(1)]; // avoid duplicating the join point
//     }
//     return full;
// }

// // click-to-add-point capture, used inside the corridor-drawing map
// function CorridorClickCapture({ onPick }: { onPick: (latlng: [number, number]) => void }) {
//     useMapEvents({
//         click(e) {
//             onPick([e.latlng.lat, e.latlng.lng]);
//         },
//     });
//     return null;
// }


// // Flies the map to fit a corridor's full path when it's picked from the dropdown
// function FlyToPath({ path }: { path: [number, number][] }) {
//     const map = useMap();
//     useEffect(() => {
//         if (path.length > 1) {
//             map.fitBounds(L.latLngBounds(path), { padding: [30, 30], maxZoom: 15 });
//         }
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [path]);
//     return null;
// }


// function RecenterMap({ center }: { center: [number, number] }) {
//     const map = useMap();
//     React.useEffect(() => {
//         map.setView(center, map.getZoom());
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [center[0], center[1]]);
//     return null;
// }

// /* ============================================================
//    Form state shape
//    ============================================================ */
// interface FormState {
//     kind: GeofenceKind;
//     name: string;
//     type: GeofenceType;
//     mapsUrl: string;
//     radiusM: string;
//     activeHoursStart: string;
//     activeHoursEnd: string;
//     isActive: boolean;
//     linkedCorridorIds: string[];      // point only — selected by clicking corridors on the map
//     routeClickedPoints: [number, number][]; // corridor only — raw clicks, before densify
//     routeComputedPath: [number, number][];  // corridor only — real road path fetched from waypoints
//     corridorWidthM: string;           // corridor only
// }

// const DEFAULT_RADIUS_BY_TYPE: Record<string, number> = {
//     School: 250,
//     Depot: 250,
//     Workshop: 200,
//     "Fuel pump": 150,
//     "Approved halt (meal)": 100,
//     Home: 200,
// };


// const EMPTY_FORM: FormState = {
//     kind: "point",
//     name: "",
//     type: "Workshop",
//     mapsUrl: "",
//     // radiusM: "",
//     radiusM: String(DEFAULT_RADIUS_BY_TYPE["Workshop"]),
//     activeHoursStart: "",
//     activeHoursEnd: "",
//     isActive: true,
//     linkedCorridorIds: [],
//     routeClickedPoints: [],
//     routeComputedPath: [],
//     corridorWidthM: "50",
// };


// export default function GeoFence() {
//     const { currentRole, schoolId } = useAuthData();
//     const canModify = ["correspondent", "administrator", "principal", "viceprincipal"].includes(
//         currentRole!
//     );

//     const [searchQuery, setSearchQuery] = useState("");
//     const [typeFilter, setTypeFilter] = useState<GeofenceType | "all">("all");

//     const [isModalOpen, setIsModalOpen] = useState(false);
//     const [editing, setEditing] = useState<IGeofence | null>(null);
//     const [form, setForm] = useState<FormState>(EMPTY_FORM);
//     const [formError, setFormError] = useState("");
//     const [toast, setToast] = useState<{ msg: string; tone: "success" | "error" } | null>(null);

//     // const { data: geofences = [], isLoading, isError, refetch } = useGetAllGeofences();
//     const { data: geofences = [], isLoading, isError, refetch } = useGetAllGeofences(schoolId ?? "");
//     const { data: corridorOptions = [] } = useGetAllGeofenceDropDown(schoolId ?? "");
//     const [focusedCorridorId, setFocusedCorridorId] = useState<string | null>(null);
//     const createMutation = useCreateGeofence();
//     const updateMutation = useUpdateGeofence();
//     const deleteMutation = useDeleteGeofence();

//     const [pointSearchTarget, setPointSearchTarget] = useState<[number, number] | null>(null);
//     const [corridorSearchTarget, setCorridorSearchTarget] = useState<[number, number] | null>(null);


//     const [routeLoading, setRouteLoading] = useState(false);

//     // useEffect(() => {
//     //     if (form.routeClickedPoints.length < 2) {
//     //         setForm((f) => ({ ...f, routeComputedPath: [] }));
//     //         return;
//     //     }
//     //     let cancelled = false;
//     //     setRouteLoading(true);
//     //     buildRoadRoute(form.routeClickedPoints).then((path) => {
//     //         if (!cancelled) {
//     //             setForm((f) => ({ ...f, routeComputedPath: path }));
//     //             setRouteLoading(false);
//     //         }
//     //     });
//     //     return () => { cancelled = true; };
//     //     // eslint-disable-next-line react-hooks/exhaustive-deps
//     // }, [form.routeClickedPoints]);

//     useEffect(() => {
//         if (form.routeClickedPoints.length < 2) {
//             setForm((f) => ({ ...f, routeComputedPath: [] }));
//             return;
//         }
//         let cancelled = false;
//         const timer = setTimeout(() => {
//             setRouteLoading(true);
//             buildRoadRoute(form.routeClickedPoints).then((path) => {
//                 if (!cancelled) {
//                     setForm((f) => ({ ...f, routeComputedPath: path }));
//                     setRouteLoading(false);
//                 }
//             });
//         }, 400);
//         return () => { cancelled = true; clearTimeout(timer); };
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [form.routeClickedPoints]);

//     const showToast = (msg: string, tone: "success" | "error" = "success") => {
//         setToast({ msg, tone });
//         setTimeout(() => setToast(null), 2800);
//     };

//     const filtered = useMemo(() => {
//         return geofences.filter((g) => {
//             const matchesSearch = g.name.toLowerCase().includes(searchQuery.toLowerCase());
//             const matchesType = typeFilter === "all" || g.type === typeFilter;
//             return matchesSearch && matchesType && g.isActive;
//         });
//     }, [geofences, searchQuery, typeFilter]);

//     // const mapCenter: [number, number] = useMemo(() => {
//     //     const firstPoint = filtered.find((g) => g.kind === "point" && g.location);
//     //     if (firstPoint) {
//     //         const [lng, lat] = firstPoint.location!.coordinates;
//     //         return [lat, lng];
//     //     }
//     //     return FALLBACK_CENTER;
//     // }, [filtered]);

//     const mapCenter: [number, number] = useMemo(() => {
//         const firstPoint = geofences.find((g) => g.kind === "point" && g.location);
//         if (firstPoint) {
//             const [lng, lat] = firstPoint.location!.coordinates;
//             return [lat, lng];
//         }
//         return FALLBACK_CENTER;
//     }, [geofences]);

//     const openCreateForm = () => {
//         setEditing(null);
//         setForm(EMPTY_FORM);
//         setFormError("");
//         setIsModalOpen(true);
//     };

//     const openEditForm = (g: IGeofence) => {
//         setEditing(g);
//         setForm({
//             kind: g.kind,
//             name: g.name,
//             type: g.type,
//             mapsUrl: g.mapsUrl || "",
//             radiusM: g.radiusM ? String(g.radiusM) : "",
//             activeHoursStart: g.activeHours?.start || "",
//             activeHoursEnd: g.activeHours?.end || "",
//             isActive: g.isActive,
//             linkedCorridorIds: g.linkedCorridorIds || [],
//             routeClickedPoints: g.routePath
//                 ? g.routePath.coordinates.map(([lng, lat]) => [lat, lng] as [number, number])
//                 : [],
//             routeComputedPath: g.routePath
//                 ? g.routePath.coordinates.map(([lng, lat]) => [lat, lng] as [number, number])
//                 : [],
//             corridorWidthM: g.corridorWidthM ? String(g.corridorWidthM) : "50",
//         });
//         setFormError("");
//         setIsModalOpen(true);
//     };

//     const closeForm = () => {
//         setIsModalOpen(false);
//         setEditing(null);
//         setForm(EMPTY_FORM);
//         setFormError("");
//     };

//     const handleSubmit = async (e: React.FormEvent) => {
//         e.preventDefault();
//         setFormError("");

//         if (!schoolId) return setFormError("Missing school context");
//         if (!form.name.trim()) return setFormError("Name is required");

//         const activeHours =
//             form.activeHoursStart && form.activeHoursEnd
//                 ? { start: form.activeHoursStart, end: form.activeHoursEnd }
//                 : undefined;

//         if (form.kind === "corridor") {
//             if (form.routeClickedPoints.length < 2) return setFormError("Click a start and end point on the map");
//             if (form.routeComputedPath.length < 2) return setFormError("Still finding the road route, please wait a moment");
//             if (!form.corridorWidthM) return setFormError("Enter a corridor width in metres");
//         } else {
//             if (!form.mapsUrl.trim()) return setFormError("Paste a Google Maps link");
//         }

//         try {
//             if (form.kind === "corridor") {
//                 const routePath: [number, number][] = form.routeComputedPath.map(
//                     ([lat, lng]) => [lng, lat] as [number, number]
//                 ); // flip to [lng,lat] for GeoJSON

//                 if (editing) {
//                     const payload: IUpdateGeofencePayload = {
//                         name: form.name,
//                         routePath,
//                         corridorWidthM: Number(form.corridorWidthM),
//                         isActive: form.isActive,
//                     };
//                     await updateMutation.mutateAsync({ schoolId, id: editing._id, payload });
//                     showToast("Corridor updated");
//                 } else {
//                     const payload: ICreateGeofencePayload = {
//                         schoolId,
//                         kind: "corridor",
//                         name: form.name,
//                         routePath,
//                         corridorWidthM: Number(form.corridorWidthM),
//                     } as ICreateGeofencePayload;
//                     await createMutation.mutateAsync(payload);
//                     showToast("Corridor created");
//                 }
//             } else {
//                 if (editing) {
//                     const payload: IUpdateGeofencePayload = {
//                         name: form.name,
//                         mapsUrl: form.mapsUrl.trim(),
//                         radiusM: form.radiusM ? Number(form.radiusM) : undefined,
//                         activeHours,
//                         isActive: form.isActive,
//                         linkedCorridorIds: form.linkedCorridorIds,
//                     };
//                     await updateMutation.mutateAsync({ schoolId, id: editing._id, payload });
//                     showToast("Geofence updated");
//                 } else {
//                     const payload: ICreateGeofencePayload = {
//                         schoolId,
//                         kind: "point",
//                         name: form.name,
//                         type: form.type,
//                         mapsUrl: form.mapsUrl.trim(),
//                         radiusM: form.radiusM ? Number(form.radiusM) : undefined,
//                         activeHours,
//                         linkedCorridorIds: form.linkedCorridorIds,
//                     } as ICreateGeofencePayload;
//                     await createMutation.mutateAsync(payload);
//                     showToast("Geofence created");
//                 }
//             }
//             closeForm();
//         } catch (err: any) {
//             setFormError(err.message || "Something went wrong");
//         }
//     };

//     const handleDelete = async (g: IGeofence) => {
//         if (!window.confirm(`Deactivate "${g.name}"? Past trips keep referencing it, it just stops matching new GPS points.`)) return;
//         try {
//             await deleteMutation.mutateAsync(g._id);
//             showToast("Geofence deactivated");
//             if (editing?._id === g._id) closeForm();
//         } catch (err: any) {
//             showToast(err.message || "Could not deactivate", "error");
//         }
//     };

//     const saving = createMutation.isPending || updateMutation.isPending;

//     const hasActiveFilters = searchQuery.trim() !== "" || typeFilter !== "all";

//     const clearFilters = () => {
//         setSearchQuery("");
//         setTypeFilter("all");
//     };

//     return (
//         <main className="p-2 space-y-6 bg-background h-full">
//             {/* ---------------- Header ---------------- */}
//             {/* <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"> */}
//             <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-1.5 mb-2  border-b-2 border-border">

//                 <div>
//                     <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
//                         <i className="fas fa-location-dot text-primary"></i>
//                         Geofences
//                     </h1>
//                     <p className="text-sm text-muted mt-1">
//                         Mark the places your buses are expected to be — school, depot.
//                     </p>
//                 </div>

//                 <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
//                     <Input
//                         id="searchGeofences"
//                         placeholder="Search by place name..."
//                         leftIcon="fas fa-search"
//                         value={searchQuery}
//                         onChange={(e) => setSearchQuery(e.target.value)}
//                         wrapperClassName="w-full sm:w-64"
//                     />

//                     <div className="w-full sm:w-64">
//                         <SearchSelect
//                             options={[
//                                 { value: "all", label: "All types" },
//                                 ...GEOFENCE_TYPES.map((t) => ({ value: t, label: t })),
//                             ]}
//                             value={typeFilter}
//                             onChange={(data) => setTypeFilter(data.value as GeofenceType | "all")}
//                             placeholder="Select type"
//                         />
//                     </div>

//                     {canModify && (
//                         <Button
//                             onClick={openCreateForm}
//                             leftIcon="fas fa-plus"
//                             variant="primary"
//                             className="w-full sm:w-auto whitespace-nowrap shrink-0"
//                         >
//                             Add Place
//                         </Button>
//                     )}
//                 </div>
//             </header>

//             {/* ---------------- Map + List ---------------- */}
//             <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4">
//                 {/* Map */}
//                 <div className="order-1 bg-surface border border-border rounded-xl  shadow-sm h-[380px] lg:h-[500px]">
//                     <MapContainer center={mapCenter} zoom={14} style={{ width: "100%", height: "100%" }}>
//                         <RecenterMap center={mapCenter} />
//                         <TileLayer
//                             attribution='&copy; OpenStreetMap contributors'
//                             url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//                         />
//                         {filtered.map((g) => {
//                             if (g.kind === "corridor") {
//                                 const latlngs = (g.routePath?.coordinates || []).map(([lng, lat]) => [lat, lng] as [number, number]);
//                                 return (
//                                     <Polyline
//                                         key={g._id}
//                                         positions={latlngs}
//                                         eventHandlers={{ click: () => canModify && openEditForm(g) }}
//                                         pathOptions={{ color: "#7C3AED", weight: 5, opacity: 0.6 }}
//                                     />
//                                 );
//                             }
//                             const [lng, lat] = g.location!.coordinates;
//                             const color = TYPE_COLOR[g.type];
//                             return (
//                                 <React.Fragment key={g._id}>
//                                     <Circle
//                                         center={[lat, lng]}
//                                         radius={g.radiusM!}
//                                         pathOptions={{ color, fillColor: color, fillOpacity: 0.15, weight: 2 }}
//                                     />
//                                     <Marker
//                                         position={[lat, lng]}
//                                         icon={markerIcon(color)}
//                                         eventHandlers={{ click: () => canModify && openEditForm(g) }}
//                                     >
//                                         <Popup>
//                                             <div className="text-sm">
//                                                 <b>{g.name}</b>
//                                                 <div className="text-xs text-muted">{g.type} · {g.radiusM} m radius</div>
//                                             </div>
//                                         </Popup>
//                                     </Marker>
//                                 </React.Fragment>
//                             );
//                         })}
//                     </MapContainer>
//                 </div>

//                 {/* List */}


//                 {/* <div className="order-2 space-y-3 max-h-[620px] overflow-y-auto pr-1">
//                     {isLoading && (
//                         <div className="space-y-3">
//                             {Array.from({ length: 4 }).map((_, i) => (
//                                 <div
//                                     key={i}
//                                     className="bg-surface border border-border rounded-xl p-4 animate-pulse space-y-2"
//                                 >
//                                     <div className="h-4 w-1/3 bg-border rounded" />
//                                     <div className="h-3 w-1/2 bg-border rounded" />
//                                     <div className="h-3 w-1/4 bg-border rounded" />
//                                 </div>
//                             ))}
//                         </div>
//                     )}

//                     {!isLoading && isError && (
//                         <div className="bg-surface border border-border rounded-xl p-6 text-center text-sm space-y-2">
//                             <i className="fas fa-triangle-exclamation text-danger text-lg" />
//                             <p className="text-muted">Couldn't load geofences.</p>
//                             <button
//                                 onClick={() => refetch()}
//                                 className="text-primary text-sm font-medium hover:underline"
//                             >
//                                 Try again
//                             </button>
//                         </div>
//                     )}

//                     {!isLoading && !isError && filtered.length === 0 && (
//                         <div className="bg-surface border border-border rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-center">
//                             <i className="fas fa-location-dot text-3xl text-muted" />
//                             <p className="text-sm text-muted">
//                                 {hasActiveFilters ? "No geofences match your search or filter." : "No geofences found."}
//                             </p>
//                             {hasActiveFilters && (
//                                 <button
//                                     onClick={clearFilters}
//                                     className="text-primary cursor-pointer text-sm font-medium hover:underline"
//                                 >
//                                     Clear filters
//                                 </button>
//                             )}
//                         </div>
//                     )}

//                     {filtered.map((g) => (
//                         <div
//                             key={g._id}
//                             className="bg-surface border border-border rounded-xl p-4 flex items-start gap-3 shadow-sm"
//                         >
//                             <div
//                                 className="w-10 h-10 rounded-lg grid place-items-center shrink-0"
//                                 style={{ background: `${TYPE_COLOR[g.type]}22`, color: TYPE_COLOR[g.type] }}
//                             >
//                                 <i className={`fas ${TYPE_ICON[g.type]}`}></i>
//                             </div>

//                             <div className="flex-1 min-w-0">
//                                 <div className="flex items-center gap-2 flex-wrap">
//                                     <b className="text-foreground truncate">{g.name}</b>
//                                     {g.isAutoGenerated && (
//                                         <span className="text-[10px] font-bold uppercase tracking-wide text-muted bg-background border border-border rounded-full px-2 py-0.5">
//                                             Auto
//                                         </span>
//                                     )}
//                                 </div>
//                                 <div className="text-xs text-muted mt-0.5">
//                                     {g.kind === "corridor" ? (
//                                         <>Route corridor · {g.corridorWidthM} m wide · {g.routePath?.coordinates.length || 0} road points</>
//                                     ) : (
//                                         <>
//                                             {g.type} · {g.radiusM} m radius
//                                             {g.activeHours && (
//                                                 <> · {g.activeHours.start}–{g.activeHours.end}</>
//                                             )}
//                                         </>
//                                     )}
//                                 </div>
//                                 {g?.mapsUrl && <a
//                                     href={g.mapsUrl}
//                                     target="_blank"
//                                     rel="noopener noreferrer"
//                                     className="inline-flex items-center gap-1 text-xs cursor-pointer text-primary hover:underline mt-1"
//                                 >
//                                     <i className="fas fa-arrow-up-right-from-square text-[10px]"></i>
//                                     Open in Google Maps
//                                 </a>}
//                             </div>

//                             {canModify && !g.isAutoGenerated && (
//                                 <div className="flex items-center gap-1 shrink-0">
//                                     <Button
//                                         variant="secondary"
//                                         size="icon"
//                                         onClick={() => openEditForm(g)}
//                                         className="rounded-full text-muted hover:text-foreground"
//                                         title="Edit"
//                                     >
//                                         <i className="fas fa-pen text-xs"></i>
//                                     </Button>
//                                     <Button
//                                         variant="danger"
//                                         size="icon"
//                                         onClick={() => handleDelete(g)}
//                                         className="rounded-full text-muted hover:text-danger"
//                                         title="Delete"
//                                     >
//                                         <i className="fas fa-trash text-xs"></i>
//                                     </Button>
//                                 </div>
//                             )}

//                         </div>
//                     ))}
//                 </div> */}

//                 <div className="order-2 space-y-3 max-h-[620px] overflow-y-auto pr-1">
//                     {isLoading && (
//                         <div className="space-y-3">
//                             {Array.from({ length: 4 }).map((_, i) => (
//                                 <div
//                                     key={i}
//                                     className="bg-surface border border-border rounded-2xl p-4 animate-pulse space-y-3"
//                                 >
//                                     <div className="flex items-center gap-3">
//                                         <div className="h-10 w-10 rounded-xl bg-border" />
//                                         <div className="flex-1 space-y-2">
//                                             <div className="h-3.5 w-1/3 bg-border rounded" />
//                                             <div className="h-3 w-1/2 bg-border rounded" />
//                                         </div>
//                                     </div>
//                                 </div>
//                             ))}
//                         </div>
//                     )}

//                     {!isLoading && isError && (
//                         <div className="bg-surface border border-border rounded-2xl p-8 text-center space-y-3">
//                             <div className="w-12 h-12 mx-auto rounded-full bg-danger/10 grid place-items-center">
//                                 <i className="fas fa-triangle-exclamation text-danger text-lg" />
//                             </div>
//                             <p className="text-muted text-sm">Couldn't load geofences.</p>
//                             <button
//                                 onClick={() => refetch()}
//                                 className="text-primary text-sm font-semibold hover:underline"
//                             >
//                                 Try again
//                             </button>
//                         </div>
//                     )}

//                     {!isLoading && !isError && filtered.length === 0 && (
//                         <div className="bg-surface border border-border rounded-2xl p-10 flex flex-col items-center justify-center gap-3 text-center">
//                             <div className="w-14 h-14 rounded-full bg-background grid place-items-center">
//                                 <i className="fas fa-location-dot text-2xl text-muted" />
//                             </div>
//                             <p className="text-sm text-muted">
//                                 {hasActiveFilters ? "No geofences match your search or filter." : "No geofences found."}
//                             </p>
//                             {hasActiveFilters && (
//                                 <button
//                                     onClick={clearFilters}
//                                     className="text-primary cursor-pointer text-sm font-semibold hover:underline"
//                                 >
//                                     Clear filters
//                                 </button>
//                             )}
//                         </div>
//                     )}

//                     {filtered.map((g) => (
//                         <div
//                             key={g._id}
//                             className="group bg-surface border border-border rounded-2xl p-4 flex items-start gap-3 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-150"
//                         >
//                             <div
//                                 className="w-11 h-11 rounded-xl grid place-items-center shrink-0 ring-1 ring-inset"
//                                 style={{
//                                     background: `${TYPE_COLOR[g.type]}1A`,
//                                     color: TYPE_COLOR[g.type],
//                                     boxShadow: `inset 0 0 0 1px ${TYPE_COLOR[g.type]}33`,
//                                 }}
//                             >
//                                 <i className={`fas ${TYPE_ICON[g.type]} text-sm`}></i>
//                             </div>

//                             <div className="flex-1 min-w-0">
//                                 <div className="flex items-center gap-2 flex-wrap">
//                                     <b className="text-foreground truncate text-[15px]">{g.name}</b>
//                                     {g.isAutoGenerated && (
//                                         <span className="text-[10px] font-bold uppercase tracking-wide text-muted bg-background border border-border rounded-full px-2 py-0.5">
//                                             Auto
//                                         </span>
//                                     )}
//                                 </div>

//                                 <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
//                                     {g.kind === "corridor" ? (
//                                         <>
//                                             <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
//                                                 {g.corridorWidthM} m wide
//                                             </span>
//                                             <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
//                                                 {g.routePath?.coordinates.length || 0} road points
//                                             </span>
//                                         </>
//                                     ) : (
//                                         <>
//                                             <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5 capitalize">
//                                                 {g.type}
//                                             </span>
//                                             <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
//                                                 {g.radiusM} m radius
//                                             </span>
//                                             {g.activeHours && (
//                                                 <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
//                                                     {g.activeHours.start}–{g.activeHours.end}
//                                                 </span>
//                                             )}
//                                         </>
//                                     )}
//                                 </div>

//                                 {g?.mapsUrl && (
//                                     <a
//                                         href={g.mapsUrl}
//                                         target="_blank"
//                                         rel="noopener noreferrer"
//                                         className="inline-flex items-center gap-1 text-xs cursor-pointer text-primary hover:underline mt-2"
//                                     >
//                                         <i className="fas fa-arrow-up-right-from-square text-[10px]"></i>
//                                         Open in Google Maps
//                                     </a>
//                                 )}
//                             </div>

//                             {canModify && !g.isAutoGenerated && (
//                                 <div className="flex items-center gap-1 shrink-0 ">
//                                     <Button
//                                         variant="secondary"
//                                         size="icon"
//                                         onClick={() => openEditForm(g)}
//                                         className="rounded-full text-muted hover:text-foreground"
//                                         title="Edit"
//                                     >
//                                         <i className="fas fa-pen text-xs"></i>
//                                     </Button>
//                                     <Button
//                                         variant="danger"
//                                         size="icon"
//                                         onClick={() => handleDelete(g)}
//                                         className="rounded-full text-muted hover:text-danger"
//                                         title="Delete"
//                                     >
//                                         <i className="fas fa-trash text-xs"></i>
//                                     </Button>
//                                 </div>
//                             )}
//                         </div>
//                     ))}
//                 </div>
//             </div>

//             {/* ---------------- Create / Edit side modal ---------------- */}
//             <SideModal
//                 isOpen={isModalOpen}
//                 onClose={closeForm}
//                 title={editing ? "Edit Geofence" : "Add Place"}
//                 width="w-full sm:w-[600px] md:w-[760px]"
//                 actions={
//                     editing && !editing.isAutoGenerated ? (
//                         <Button
//                             variant="ghost"
//                             size="icon"
//                             onClick={() => handleDelete(editing)}
//                             className="rounded-full text-muted hover:text-danger"
//                             title="Deactivate"
//                         >
//                             <i className="fa-solid fa-trash text-sm"></i>
//                         </Button>
//                     ) : undefined
//                 }
//             >
//                 <form onSubmit={handleSubmit} className="space-y-4">
//                     {!editing && (
//                         <div>
//                             <Label htmlFor="geofenceKind" isRequired>Type</Label>
//                             <div id="geofenceKind" className="flex gap-2 mt-1">
//                                 <Button
//                                     type="button"
//                                     variant={form.kind === "point" ? "primary" : "outline"}
//                                     onClick={() => setForm((f) => ({ ...f, kind: "point" }))}
//                                     className="flex-1"
//                                 >
//                                     📍 Place
//                                 </Button>
//                                 <Button
//                                     type="button"
//                                     variant={form.kind === "corridor" ? "primary" : "outline"}
//                                     onClick={() => setForm((f) => ({ ...f, kind: "corridor" }))}
//                                     className="flex-1"
//                                 >
//                                     🧭 Route corridor
//                                 </Button>
//                             </div>
//                         </div>
//                     )}

//                     <Input
//                         id="geofenceName"
//                         label="Name"
//                         placeholder="e.g., Sri Murugan Auto Works"
//                         value={form.name}
//                         onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
//                         required
//                     />

//                     {form.kind === "point" && (
//                         <>
//                             <div>
//                                 <SearchSelect
//                                     options={GEOFENCE_TYPES.filter((t) => t !== "Route stop").map((t) => ({
//                                         value: t,
//                                         label: t,
//                                     }))}
//                                     value={form.type}
//                                     onChange={(data) => setForm((f) => ({ ...f, type: data.value as GeofenceType }))}
//                                     placeholder="Select type"
//                                     isClearable={false}
//                                     label={"Location"}
//                                 />
//                             </div>

//                             <Input
//                                 id="geofenceMapsUrl"
//                                 label="Google Maps link"
//                                 placeholder="Paste the Google Maps URL for this place"
//                                 leftIcon="fas fa-map-location-dot"
//                                 value={form.mapsUrl}
//                                 onChange={(e) => setForm((f) => ({ ...f, mapsUrl: e.target.value }))}
//                                 required
//                             />

//                             {/* <Input
//                                 id="geofenceRadius"
//                                 label="Radius in meters (optional)"
//                                 type="number"
//                                 placeholder="Auto-set by type if left blank"
//                                 value={form.radiusM}
//                                 onChange={(e) => setForm((f) => ({ ...f, radiusM: e.target.value }))}
//                             /> */}

//                             <Input
//                                 id="geofenceRadius"
//                                 label="Radius in meters (optional)"
//                                 type="number"
//                                 placeholder={`Default for ${form.type}: ${DEFAULT_RADIUS_BY_TYPE[form.type] ?? "—"} m`}
//                                 value={form.radiusM}
//                                 onChange={(e) => setForm((f) => ({ ...f, radiusM: e.target.value }))}
//                             />

//                             <div>
//                                 <label className="text-sm font-medium text-foreground mb-1 block">
//                                     Linked route corridors
//                                 </label>

//                                 <SearchSelect
//                                     options={corridorOptions
//                                         .filter((c) => !form.linkedCorridorIds.includes(c._id))
//                                         .map((c) => ({ value: c._id, label: c.name }))}
//                                     value={null}
//                                     placeholder="Search and select a corridor..."
//                                     onChange={(data) => {
//                                         const id = String(data.value);
//                                         setForm((f) => ({ ...f, linkedCorridorIds: [...f.linkedCorridorIds, id] }));
//                                         setFocusedCorridorId(id);
//                                     }}
//                                 />

//                                 <div className="h-[220px] rounded-lg overflow-hidden border border-border mt-2">
//                                     <MapContainer center={mapCenter} zoom={13} style={{ width: "100%", height: "100%" }}>
//                                         <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
//                                         <FlyToLocation target={pointSearchTarget} />

//                                         {geofences.filter((g) => g.kind === "corridor").map((c) => {
//                                             const latlngs = (c.routePath?.coordinates || []).map(([lng, lat]) => [lat, lng] as [number, number]);
//                                             const selected = form.linkedCorridorIds.includes(c._id);
//                                             return (
//                                                 <Polyline
//                                                     key={c._id}
//                                                     positions={latlngs}
//                                                     eventHandlers={{
//                                                         click: () => {
//                                                             setForm((f) => ({
//                                                                 ...f,
//                                                                 linkedCorridorIds: selected
//                                                                     ? f.linkedCorridorIds.filter((id) => id !== c._id)
//                                                                     : [...f.linkedCorridorIds, c._id],
//                                                             }));
//                                                             setFocusedCorridorId(selected ? null : c._id);
//                                                         },
//                                                     }}
//                                                     pathOptions={{ color: selected ? "#059669" : "#94A3B8", weight: selected ? 6 : 4, opacity: selected ? 0.9 : 0.5 }}
//                                                 />
//                                             );
//                                         })}
//                                         {focusedCorridorId && (() => {
//                                             const c = geofences.find((g) => g._id === focusedCorridorId && g.kind === "corridor");
//                                             const path = (c?.routePath?.coordinates || []).map(([lng, lat]) => [lat, lng] as [number, number]);
//                                             return <FlyToPath path={path} />;
//                                         })()}
//                                     </MapContainer>

//                                     <MapSearchBox onSelect={(lat, lng) => setPointSearchTarget([lat, lng])} />

//                                 </div>

//                                 {form.linkedCorridorIds.length > 0 && (
//                                     <div className="flex flex-wrap gap-2 mt-2">
//                                         {form.linkedCorridorIds.map((id) => {
//                                             const c = corridorOptions.find((opt: any) => opt._id === id);
//                                             return (
//                                                 <span
//                                                     key={id}
//                                                     onClick={() => setFocusedCorridorId(id)}
//                                                     className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full cursor-pointer"
//                                                 >
//                                                     {c?.name || id}
//                                                     <button
//                                                         type="button"
//                                                         onClick={(e) => {
//                                                             e.stopPropagation();
//                                                             setForm((f) => ({
//                                                                 ...f,
//                                                                 linkedCorridorIds: f.linkedCorridorIds.filter((x) => x !== id),
//                                                             }));
//                                                             if (focusedCorridorId === id) setFocusedCorridorId(null);
//                                                         }}
//                                                         className="hover:text-danger"
//                                                         title="Remove"
//                                                     >
//                                                         <i className="fas fa-xmark text-[10px]"></i>
//                                                     </button>
//                                                 </span>
//                                             );
//                                         })}
//                                     </div>
//                                 )}
//                             </div>
//                         </>
//                     )}

//                     {form.kind === "corridor" && (
//                         <>
//                             <div>
//                                 <label className="text-sm font-medium text-foreground mb-1 block">
//                                     Click the start point, then the end point (add extra clicks only if the route must pass through specific stops). The road in between is filled in automatically.
//                                 </label>
//                                 <div className="h-[320px] rounded-lg overflow-hidden border border-border relative">
//                                     <MapContainer center={mapCenter} zoom={13} style={{ width: "100%", height: "100%" }}>
//                                         <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
//                                         <FlyToLocation target={corridorSearchTarget} />

//                                         <CorridorClickCapture
//                                             onPick={(latlng) =>
//                                                 setForm((f) => ({ ...f, routeClickedPoints: [...f.routeClickedPoints, latlng] }))
//                                             }
//                                         />
//                                         {form.routeComputedPath.length > 1 && (
//                                             <Polyline
//                                                 positions={form.routeComputedPath}
//                                                 pathOptions={{ color: "#7C3AED", weight: 5 }}
//                                             />
//                                         )}
//                                         {/* {form.routeClickedPoints.map((p, i) => (
//                                             <Marker key={i} position={p} icon={markerIcon(i === 0 ? "#059669" : i === form.routeClickedPoints.length - 1 ? "#E11D48" : "#7C3AED")} />
//                                         ))} */}

//                                         {form.routeClickedPoints.map((p, i) => (
//                                             <Marker
//                                                 key={i}
//                                                 position={p}
//                                                 draggable
//                                                 icon={markerIcon(i === 0 ? "#059669" : i === form.routeClickedPoints.length - 1 ? "#E11D48" : "#7C3AED")}
//                                                 eventHandlers={{
//                                                     dragend: (e) => {
//                                                         const { lat, lng } = (e.target as L.Marker).getLatLng();
//                                                         setForm((f) => {
//                                                             const next = [...f.routeClickedPoints];
//                                                             next[i] = [lat, lng];
//                                                             return { ...f, routeClickedPoints: next };
//                                                         });
//                                                     },
//                                                 }}
//                                             >
//                                                 <Popup>
//                                                     <div className="text-xs space-y-1.5 min-w-[120px]">
//                                                         <div className="font-semibold text-foreground">
//                                                             {i === 0 ? "Start point" : i === form.routeClickedPoints.length - 1 ? "End point" : `Waypoint ${i}`}
//                                                         </div>
//                                                         <button
//                                                             type="button"
//                                                             onClick={() =>
//                                                                 setForm((f) => ({
//                                                                     ...f,
//                                                                     routeClickedPoints: f.routeClickedPoints.filter((_, idx) => idx !== i),
//                                                                 }))
//                                                             }
//                                                             className="text-danger hover:underline font-medium"
//                                                         >
//                                                             <i className="fas fa-trash text-[10px] mr-1"></i>
//                                                             Delete this point
//                                                         </button>
//                                                     </div>
//                                                 </Popup>
//                                             </Marker>
//                                         ))}
//                                     </MapContainer>
//                                     <MapSearchBox onSelect={(lat, lng) => setCorridorSearchTarget([lat, lng])} />

//                                     {routeLoading && (
//                                         <div className="absolute top-2 right-2 bg-surface border border-border rounded-lg px-2 py-1 text-xs text-muted shadow">
//                                             Finding road route...
//                                         </div>
//                                     )}
//                                 </div>
//                                 <div className="flex justify-between items-center mt-1">
//                                     <span className="text-xs text-muted">
//                                         {form.routeClickedPoints.length} waypoint(s) · {form.routeComputedPath.length} road points mapped
//                                     </span>
//                                     {form.routeClickedPoints.length > 0 && (
//                                         <button
//                                             type="button"
//                                             onClick={() => setForm((f) => ({ ...f, routeClickedPoints: f.routeClickedPoints.slice(0, -1) }))}
//                                             className="text-xs text-danger hover:underline"
//                                         >
//                                             Undo last point
//                                         </button>
//                                     )}
//                                 </div>
//                             </div>

//                             <Input
//                                 id="corridorWidth"
//                                 label="Corridor width in meters"
//                                 type="number"
//                                 placeholder="e.g., 120"
//                                 value={form.corridorWidthM}
//                                 onChange={(e) => setForm((f) => ({ ...f, corridorWidthM: e.target.value }))}
//                                 required
//                             />
//                         </>
//                     )}

//                     {form.type === "Approved halt (meal)" && (
//                         <div className="grid grid-cols-2 gap-3">
//                             <Input
//                                 id="activeHoursStart"
//                                 label="Active from"
//                                 type="time"
//                                 value={form.activeHoursStart}
//                                 onChange={(e) => setForm((f) => ({ ...f, activeHoursStart: e.target.value }))}
//                             />
//                             <Input
//                                 id="activeHoursEnd"
//                                 label="Active until"
//                                 type="time"
//                                 value={form.activeHoursEnd}
//                                 onChange={(e) => setForm((f) => ({ ...f, activeHoursEnd: e.target.value }))}
//                             />
//                         </div>
//                     )}

//                     {editing && (
//                         <label className="flex items-center gap-2 text-sm text-foreground">
//                             <input
//                                 type="checkbox"
//                                 checked={form.isActive}
//                                 onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
//                             />
//                             Active
//                         </label>
//                     )}

//                     {formError && (
//                         <div className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2">
//                             {formError}
//                         </div>
//                     )}

//                     <div className="flex gap-3 pt-2">
//                         <Button type="button" variant="outline" onClick={closeForm} className="flex-1">
//                             Cancel
//                         </Button>
//                         <Button
//                             type="submit"
//                             variant="primary"
//                             disabled={saving}
//                             leftIcon={saving ? "fas fa-spinner fa-spin" : "fas fa-check"}
//                             className="flex-1"
//                         >
//                             {saving ? "Saving..." : editing ? "Save changes" : "Create"}
//                         </Button>
//                     </div>
//                 </form>
//             </SideModal>

//             {/* ---------------- Toast ---------------- */}
//             {toast && (
//                 <div
//                     className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium text-inverse ${toast.tone === "success" ? "bg-foreground" : "bg-danger"
//                         }`}
//                 >
//                     {toast.msg}
//                 </div>
//             )}
//         </main>
//     );
// }


// google maps version
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    APIProvider,
    Map,
    InfoWindow,
    useMap,
    useMapsLibrary,
} from "@vis.gl/react-google-maps";

import {
    useGetAllGeofences,
    useCreateGeofence,
    useUpdateGeofence,
    useDeleteGeofence,
    type IGeofence,
    type GeofenceType,
    type ICreateGeofencePayload,
    type IUpdateGeofencePayload,
    type GeofenceKind,
    useGetAllGeofenceDropDown,
} from "../../../api_services/transport_api/geoFenceApi";
import { useAuthData } from "../../../hooks/useAuthData";
import { Input, Label } from "../../../shared/ui/Input";
import { Button } from "../../../shared/ui/Button";
import { SideModal } from "../../../shared/ui/SideModal";
import { SearchSelect } from "../../../shared/ui/SearchSelect";
import { FlyToLocation, MapSearchBox } from "./MapSearchBox";

/* ============================================================
   Google Maps config
   ============================================================ */
// NOTE: adjust this to whatever your bundler exposes env vars as
// (Vite: import.meta.env.VITE_..., CRA: process.env.REACT_APP_..., Next: process.env.NEXT_PUBLIC_...)
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string;
const MAP_LIBRARIES: ("places" | "geometry")[] = ["places", "geometry"];
const GOOGLE_MAPS_MAP_ID = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string;

/* ============================================================
   Static config (unchanged)
   ============================================================ */
export const GEOFENCE_TYPES: GeofenceType[] = [
    "School",
    "Depot",
    "Workshop",
    "Fuel pump",
    "Route stop",
    "Approved halt (meal)",
    "Home",
];

export const TYPE_COLOR: Record<GeofenceType, string> = {
    School: "#059669",
    Depot: "#059669",
    Workshop: "#0284C7",
    "Fuel pump": "#0D9488",
    "Route stop": "#4F46E5",
    "Approved halt (meal)": "#D97706",
    "Route corridor": "#7C3AED",
    Home: "#DB2777",
};

export const TYPE_ICON: Record<GeofenceType, string> = {
    School: "fa-school",
    Depot: "fa-warehouse",
    Workshop: "fa-screwdriver-wrench",
    "Fuel pump": "fa-gas-pump",
    "Route stop": "fa-bus",
    "Approved halt (meal)": "fa-utensils",
    "Route corridor": "fa-route",
    Home: "fa-house",
};

const FALLBACK_CENTER: [number, number] = [13.0827, 80.2707]; // used only when no geofences exist yet

function toLatLng(p: [number, number]): google.maps.LatLngLiteral {
    return { lat: p[0], lng: p[1] };
}

// function markerIcon(color: string): google.maps.Symbol | undefined {
//     if (typeof window === "undefined" || !window.google?.maps?.SymbolPath) return undefined;
//     return {
//         path: google.maps.SymbolPath.CIRCLE,
//         scale: 8,
//         fillColor: color,
//         fillOpacity: 1,
//         strokeColor: "#ffffff",
//         strokeWeight: 3,
//     };
// }

function buildPin(color: string, markerLib: google.maps.MarkerLibrary): HTMLElement {
    return new markerLib.PinElement({
        background: color,
        borderColor: "#ffffff",
        glyphColor: "#ffffff",
        scale: 0.9,
    }) as unknown as HTMLElement;
}


/* ============================================================
   Road routing — Google Routes API (replaces the old OSRM calls)
   One call handles the whole waypoint chain (start, stops, end) at once,
   instead of fetching pair-by-pair like the OSRM version did.
   ============================================================ */
async function fetchRoadRouteGoogle(waypoints: [number, number][]): Promise<[number, number][]> {
    if (waypoints.length < 2) return waypoints;

    const [originLat, originLng] = waypoints[0];
    const [destLat, destLng] = waypoints[waypoints.length - 1];
    const intermediates = waypoints.slice(1, -1).map(([lat, lng]) => ({
        location: { latLng: { latitude: lat, longitude: lng } },
    }));

    try {
        const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
                "X-Goog-FieldMask": "routes.polyline.encodedPolyline",
            },
            body: JSON.stringify({
                origin: { location: { latLng: { latitude: originLat, longitude: originLng } } },
                destination: { location: { latLng: { latitude: destLat, longitude: destLng } } },
                intermediates,
                travelMode: "DRIVE",
                polylineQuality: "HIGH_QUALITY",
            }),
        });

        if (!res.ok) throw new Error(`Routes API ${res.status}`);
        const data = await res.json();
        const encoded = data?.routes?.[0]?.polyline?.encodedPolyline;
        if (!encoded || !window.google?.maps?.geometry) return waypoints; // fallback: straight lines

        const decoded = google.maps.geometry.encoding.decodePath(encoded);
        return decoded.map((p) => [p.lat(), p.lng()] as [number, number]);
    } catch (err) {
        console.error("Routes API failed, falling back to straight lines between waypoints:", err);
        return waypoints;
    }
}

/* ============================================================
   Small reusable map primitives
   (Google Maps' React wrapper doesn't ship Circle/Polyline/Marker
   components out of the box the way react-leaflet does, so these
   wrap the plain google.maps.* classes via the shared map instance.)
   ============================================================ */

function RecenterMap({ center }: { center: google.maps.LatLngLiteral }) {
    const map = useMap();
    useEffect(() => {
        if (map) map.panTo(center);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [center.lat, center.lng]);
    return null;
}

function MapClickCapture({ onPick }: { onPick: (latlng: [number, number]) => void }) {
    const map = useMap();
    useEffect(() => {
        if (!map) return;
        const listener = map.addListener("click", (e: google.maps.MapMouseEvent) => {
            if (e.latLng) onPick([e.latLng.lat(), e.latLng.lng()]);
        });
        return () => listener.remove();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map]);
    return null;
}

function FlyToPath({ path }: { path: google.maps.LatLngLiteral[] }) {
    const map = useMap();
    useEffect(() => {
        if (!map || path.length < 2) return;
        const bounds = new google.maps.LatLngBounds();
        path.forEach((p) => bounds.extend(p));
        map.fitBounds(bounds, 30);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, path]);
    return null;
}

function GCircle({
    center,
    radius,
    color,
}: {
    center: google.maps.LatLngLiteral;
    radius: number;
    color: string;
}) {
    const map = useMap();
    const [circle, setCircle] = useState<google.maps.Circle | null>(null);

    useEffect(() => {
        if (!map) return;
        const c = new google.maps.Circle({
            map,
            center,
            radius,
            strokeColor: color,
            strokeWeight: 2,
            fillColor: color,
            fillOpacity: 0.15,
        });
        setCircle(c);
        return () => c.setMap(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map]);

    useEffect(() => {
        if (!circle) return;
        circle.setCenter(center);
        circle.setRadius(radius);
        circle.setOptions({ strokeColor: color, fillColor: color });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [circle, center.lat, center.lng, radius, color]);

    return null;
}

function GPolyline({
    path,
    color,
    weight = 5,
    opacity = 0.6,
    onClick,
}: {
    path: google.maps.LatLngLiteral[];
    color: string;
    weight?: number;
    opacity?: number;
    onClick?: () => void;
}) {
    const map = useMap();
    const [line, setLine] = useState<google.maps.Polyline | null>(null);
    const onClickRef = useRef(onClick);
    onClickRef.current = onClick;

    useEffect(() => {
        if (!map) return;
        const pl = new google.maps.Polyline({
            map,
            path,
            strokeColor: color,
            strokeWeight: weight,
            strokeOpacity: opacity,
        });
        pl.addListener("click", () => onClickRef.current?.());
        setLine(pl);
        return () => {
            google.maps.event.clearInstanceListeners(pl);
            pl.setMap(null);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map]);

    useEffect(() => {
        if (!line) return;
        line.setPath(path);
        line.setOptions({ strokeColor: color, strokeWeight: weight, strokeOpacity: opacity });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [line, path, color, weight, opacity]);

    return null;
}

// function GMarker({
//     position,
//     icon,
//     draggable,
//     onClick,
//     onDragEnd,
//     children,
// }: {
//     position: google.maps.LatLngLiteral;
//     icon?: google.maps.Symbol;
//     draggable?: boolean;
//     onClick?: () => void;
//     onDragEnd?: (lat: number, lng: number) => void;
//     children?: React.ReactNode; // rendered inside an InfoWindow shown on click, same as the old <Popup>
// }) {
//     const map = useMap();
//     const [marker, setMarker] = useState<google.maps.Marker | null>(null);
//     const [open, setOpen] = useState(false);
//     const onClickRef = useRef(onClick);
//     const onDragEndRef = useRef(onDragEnd);
//     onClickRef.current = onClick;
//     onDragEndRef.current = onDragEnd;

//     useEffect(() => {
//         if (!map) return;
//         const m = new google.maps.Marker({ map, position, icon, draggable });
//         m.addListener("click", () => {
//             setOpen(true);
//             onClickRef.current?.();
//         });
//         m.addListener("dragend", () => {
//             const pos = m.getPosition();
//             if (pos) onDragEndRef.current?.(pos.lat(), pos.lng());
//         });
//         setMarker(m);
//         return () => {
//             google.maps.event.clearInstanceListeners(m);
//             m.setMap(null);
//         };
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [map]);

//     useEffect(() => {
//         if (!marker) return;
//         marker.setPosition(position);
//         if (icon) marker.setIcon(icon);
//         marker.setDraggable(!!draggable);
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [marker, position.lat, position.lng, icon, draggable]);

//     if (open && marker && children) {
//         return (
//             <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
//                 {children}
//             </InfoWindow>
//         );
//     }
//     return null;
// }

function GMarker({
    position,
    color = "#4F46E5",
    draggable,
    onClick,
    onDragEnd,
    children,
}: {
    position: google.maps.LatLngLiteral;
    color?: string;
    draggable?: boolean;
    onClick?: () => void;
    onDragEnd?: (lat: number, lng: number) => void;
    children?: React.ReactNode;
}) {
    const map = useMap();
    const markerLib = useMapsLibrary("marker");
    const [marker, setMarker] = useState<google.maps.marker.AdvancedMarkerElement | null>(null);
    const [open, setOpen] = useState(false);
    const onClickRef = useRef(onClick);
    const onDragEndRef = useRef(onDragEnd);
    onClickRef.current = onClick;
    onDragEndRef.current = onDragEnd;

    useEffect(() => {
        if (!map || !markerLib) return;
        const m = new markerLib.AdvancedMarkerElement({
            map,
            position,
            content: buildPin(color, markerLib),
            gmpDraggable: draggable,
        });
        const handleClick = () => {
            setOpen(true);
            onClickRef.current?.();
        };
        const handleDragEnd = () => {
            const pos = m.position;
            if (pos) onDragEndRef.current?.(Number(pos.lat), Number(pos.lng));
        };
        m.addEventListener("gmp-click", handleClick);
        m.addEventListener("gmp-dragend", handleDragEnd);
        setMarker(m);
        return () => {
            m.removeEventListener("gmp-click", handleClick);
            m.removeEventListener("gmp-dragend", handleDragEnd);
            m.map = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, markerLib]);

    useEffect(() => {
        if (!marker || !markerLib) return;
        marker.position = position;
        marker.content = buildPin(color, markerLib);
        marker.gmpDraggable = !!draggable;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [marker, position.lat, position.lng, color, draggable]);

    if (open && marker && children) {
        return (
            <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
                {children}
            </InfoWindow>
        );
    }
    return null;
}

/* ============================================================
   Form state shape (unchanged)
   ============================================================ */
interface FormState {
    kind: GeofenceKind;
    name: string;
    type: GeofenceType;
    mapsUrl: string;
    radiusM: string;
    activeHoursStart: string;
    activeHoursEnd: string;
    isActive: boolean;
    linkedCorridorIds: string[];      // point only — selected by clicking corridors on the map
    routeClickedPoints: [number, number][]; // corridor only — raw clicks, before densify
    routeComputedPath: [number, number][];  // corridor only — real road path fetched from waypoints
    corridorWidthM: string;           // corridor only
}

const DEFAULT_RADIUS_BY_TYPE: Record<string, number> = {
    School: 250,
    Depot: 250,
    Workshop: 200,
    "Fuel pump": 150,
    "Approved halt (meal)": 100,
    Home: 200,
};

const EMPTY_FORM: FormState = {
    kind: "point",
    name: "",
    type: "Workshop",
    mapsUrl: "",
    radiusM: String(DEFAULT_RADIUS_BY_TYPE["Workshop"]),
    activeHoursStart: "",
    activeHoursEnd: "",
    isActive: true,
    linkedCorridorIds: [],
    routeClickedPoints: [],
    routeComputedPath: [],
    corridorWidthM: "50",
};

export default function GeoFence() {
    const { currentRole, schoolId } = useAuthData();
    const canModify = ["correspondent", "administrator", "principal", "viceprincipal"].includes(
        currentRole!
    );

    const [searchQuery, setSearchQuery] = useState("");
    const [typeFilter, setTypeFilter] = useState<GeofenceType | "all">("all");

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState<IGeofence | null>(null);
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [formError, setFormError] = useState("");
    const [toast, setToast] = useState<{ msg: string; tone: "success" | "error" } | null>(null);

    const { data: geofences = [], isLoading, isError, refetch } = useGetAllGeofences(schoolId ?? "");
    const { data: corridorOptions = [] } = useGetAllGeofenceDropDown(schoolId ?? "");
    const [focusedCorridorId, setFocusedCorridorId] = useState<string | null>(null);
    const createMutation = useCreateGeofence();
    const updateMutation = useUpdateGeofence();
    const deleteMutation = useDeleteGeofence();

    const [pointSearchTarget, setPointSearchTarget] = useState<[number, number] | null>(null);
    const [corridorSearchTarget, setCorridorSearchTarget] = useState<[number, number] | null>(null);

    const [routeLoading, setRouteLoading] = useState(false);

    useEffect(() => {
        if (form.routeClickedPoints.length < 2) {
            setForm((f) => ({ ...f, routeComputedPath: [] }));
            return;
        }
        let cancelled = false;
        const timer = setTimeout(() => {
            setRouteLoading(true);
            fetchRoadRouteGoogle(form.routeClickedPoints).then((path) => {
                if (!cancelled) {
                    setForm((f) => ({ ...f, routeComputedPath: path }));
                    setRouteLoading(false);
                }
            });
        }, 400);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.routeClickedPoints]);

    const showToast = (msg: string, tone: "success" | "error" = "success") => {
        setToast({ msg, tone });
        setTimeout(() => setToast(null), 2800);
    };

    const filtered = useMemo(() => {
        return geofences.filter((g) => {
            const matchesSearch = g.name.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesType = typeFilter === "all" || g.type === typeFilter;
            return matchesSearch && matchesType && g.isActive;
        });
    }, [geofences, searchQuery, typeFilter]);

    const mapCenter: [number, number] = useMemo(() => {
        const firstPoint = geofences.find((g) => g.kind === "point" && g.location);
        if (firstPoint) {
            const [lng, lat] = firstPoint.location!.coordinates;
            return [lat, lng];
        }
        return FALLBACK_CENTER;
    }, [geofences]);
    const mapCenterLatLng = useMemo(() => toLatLng(mapCenter), [mapCenter[0], mapCenter[1]]);

    const openCreateForm = () => {
        setEditing(null);
        setForm(EMPTY_FORM);
        setFormError("");
        setIsModalOpen(true);
    };

    const openEditForm = (g: IGeofence) => {
        setEditing(g);
        setForm({
            kind: g.kind,
            name: g.name,
            type: g.type,
            mapsUrl: g.mapsUrl || "",
            radiusM: g.radiusM ? String(g.radiusM) : "",
            activeHoursStart: g.activeHours?.start || "",
            activeHoursEnd: g.activeHours?.end || "",
            isActive: g.isActive,
            linkedCorridorIds: g.linkedCorridorIds || [],
            routeClickedPoints: g.routePath
                ? g.routePath.coordinates.map(([lng, lat]) => [lat, lng] as [number, number])
                : [],
            routeComputedPath: g.routePath
                ? g.routePath.coordinates.map(([lng, lat]) => [lat, lng] as [number, number])
                : [],
            corridorWidthM: g.corridorWidthM ? String(g.corridorWidthM) : "50",
        });
        setFormError("");
        setIsModalOpen(true);
    };

    const closeForm = () => {
        setIsModalOpen(false);
        setEditing(null);
        setForm(EMPTY_FORM);
        setFormError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError("");

        if (!schoolId) return setFormError("Missing school context");
        if (!form.name.trim()) return setFormError("Name is required");

        const activeHours =
            form.activeHoursStart && form.activeHoursEnd
                ? { start: form.activeHoursStart, end: form.activeHoursEnd }
                : undefined;

        if (form.kind === "corridor") {
            if (form.routeClickedPoints.length < 2) return setFormError("Click a start and end point on the map");
            if (form.routeComputedPath.length < 2) return setFormError("Still finding the road route, please wait a moment");
            if (!form.corridorWidthM) return setFormError("Enter a corridor width in metres");
        } else {
            if (!form.mapsUrl.trim()) return setFormError("Paste a Google Maps link");
        }

        try {
            if (form.kind === "corridor") {
                const routePath: [number, number][] = form.routeComputedPath.map(
                    ([lat, lng]) => [lng, lat] as [number, number]
                ); // flip to [lng,lat] for GeoJSON

                if (editing) {
                    const payload: IUpdateGeofencePayload = {
                        name: form.name,
                        routePath,
                        corridorWidthM: Number(form.corridorWidthM),
                        isActive: form.isActive,
                    };
                    await updateMutation.mutateAsync({ schoolId, id: editing._id, payload });
                    showToast("Corridor updated");
                } else {
                    const payload: ICreateGeofencePayload = {
                        schoolId,
                        kind: "corridor",
                        name: form.name,
                        routePath,
                        corridorWidthM: Number(form.corridorWidthM),
                    } as ICreateGeofencePayload;
                    await createMutation.mutateAsync(payload);
                    showToast("Corridor created");
                }
            } else {
                if (editing) {
                    const payload: IUpdateGeofencePayload = {
                        name: form.name,
                        mapsUrl: form.mapsUrl.trim(),
                        radiusM: form.radiusM ? Number(form.radiusM) : undefined,
                        activeHours,
                        isActive: form.isActive,
                        linkedCorridorIds: form.linkedCorridorIds,
                    };
                    await updateMutation.mutateAsync({ schoolId, id: editing._id, payload });
                    showToast("Geofence updated");
                } else {
                    const payload: ICreateGeofencePayload = {
                        schoolId,
                        kind: "point",
                        name: form.name,
                        type: form.type,
                        mapsUrl: form.mapsUrl.trim(),
                        radiusM: form.radiusM ? Number(form.radiusM) : undefined,
                        activeHours,
                        linkedCorridorIds: form.linkedCorridorIds,
                    } as ICreateGeofencePayload;
                    await createMutation.mutateAsync(payload);
                    showToast("Geofence created");
                }
            }
            closeForm();
        } catch (err: any) {
            setFormError(err.message || "Something went wrong");
        }
    };

    const handleDelete = async (g: IGeofence) => {
        if (!window.confirm(`Deactivate "${g.name}"? Past trips keep referencing it, it just stops matching new GPS points.`)) return;
        try {
            await deleteMutation.mutateAsync(g._id);
            showToast("Geofence deactivated");
            if (editing?._id === g._id) closeForm();
        } catch (err: any) {
            showToast(err.message || "Could not deactivate", "error");
        }
    };

    const saving = createMutation.isPending || updateMutation.isPending;
    const hasActiveFilters = searchQuery.trim() !== "" || typeFilter !== "all";

    const clearFilters = () => {
        setSearchQuery("");
        setTypeFilter("all");
    };

    return (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={MAP_LIBRARIES}>
            <main className="p-2 space-y-6 bg-background h-full">
                {/* ---------------- Header ---------------- */}
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-1.5 mb-2 border-b-2 border-border">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
                            <i className="fas fa-location-dot text-primary"></i>
                            Geofences
                        </h1>
                        <p className="text-sm text-muted mt-1">
                            Mark the places your buses are expected to be — school, depot.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                        <Input
                            id="searchGeofences"
                            placeholder="Search by place name..."
                            leftIcon="fas fa-search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            wrapperClassName="w-full sm:w-64"
                        />

                        <div className="w-full sm:w-64">
                            <SearchSelect
                                options={[
                                    { value: "all", label: "All types" },
                                    ...GEOFENCE_TYPES.map((t) => ({ value: t, label: t })),
                                ]}
                                value={typeFilter}
                                onChange={(data) => setTypeFilter(data.value as GeofenceType | "all")}
                                placeholder="Select type"
                            />
                        </div>

                        {canModify && (
                            <Button
                                onClick={openCreateForm}
                                leftIcon="fas fa-plus"
                                variant="primary"
                                className="w-full sm:w-auto whitespace-nowrap shrink-0"
                            >
                                Add Place
                            </Button>
                        )}
                    </div>
                </header>

                {/* ---------------- Map + List ---------------- */}
                <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4">
                    {/* Map */}
                    <div className="order-1 bg-surface border border-border rounded-xl shadow-sm h-[380px] lg:h-[500px]">
                        <Map
                            mapId={GOOGLE_MAPS_MAP_ID}
                            defaultCenter={mapCenterLatLng}
                            defaultZoom={14}
                            disableDefaultUI={false}
                            gestureHandling="greedy"
                            style={{ width: "100%", height: "100%" }}
                        >
                            <RecenterMap center={mapCenterLatLng} />
                            {filtered.map((g) => {
                                if (g.kind === "corridor") {
                                    const path = (g.routePath?.coordinates || []).map(
                                        ([lng, lat]) => toLatLng([lat, lng])
                                    );
                                    return (
                                        <GPolyline
                                            key={g._id}
                                            path={path}
                                            color="#7C3AED"
                                            weight={5}
                                            opacity={0.6}
                                            onClick={() => canModify && openEditForm(g)}
                                        />
                                    );
                                }
                                const [lng, lat] = g.location!.coordinates;
                                const color = TYPE_COLOR[g.type];
                                return (
                                    <React.Fragment key={g._id}>
                                        <GCircle center={{ lat, lng }} radius={g.radiusM!} color={color} />
                                        <GMarker position={{ lat, lng }} color={color}
                                            // icon={markerIcon(color)}
                                            onClick={() => canModify && openEditForm(g)}
                                        >
                                            <div className="text-sm">
                                                <b>{g.name}</b>
                                                <div className="text-xs text-muted">{g.type} · {g.radiusM} m radius</div>
                                            </div>
                                        </GMarker>
                                    </React.Fragment>
                                );
                            })}
                        </Map>
                    </div>

                    {/* List */}
                    <div className="order-2 space-y-3 max-h-[620px] overflow-y-auto pr-1">
                        {isLoading && (
                            <div className="space-y-3">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div
                                        key={i}
                                        className="bg-surface border border-border rounded-2xl p-4 animate-pulse space-y-3"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-xl bg-border" />
                                            <div className="flex-1 space-y-2">
                                                <div className="h-3.5 w-1/3 bg-border rounded" />
                                                <div className="h-3 w-1/2 bg-border rounded" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!isLoading && isError && (
                            <div className="bg-surface border border-border rounded-2xl p-8 text-center space-y-3">
                                <div className="w-12 h-12 mx-auto rounded-full bg-danger/10 grid place-items-center">
                                    <i className="fas fa-triangle-exclamation text-danger text-lg" />
                                </div>
                                <p className="text-muted text-sm">Couldn't load geofences.</p>
                                <button
                                    onClick={() => refetch()}
                                    className="text-primary text-sm font-semibold hover:underline"
                                >
                                    Try again
                                </button>
                            </div>
                        )}

                        {!isLoading && !isError && filtered.length === 0 && (
                            <div className="bg-surface border border-border rounded-2xl p-10 flex flex-col items-center justify-center gap-3 text-center">
                                <div className="w-14 h-14 rounded-full bg-background grid place-items-center">
                                    <i className="fas fa-location-dot text-2xl text-muted" />
                                </div>
                                <p className="text-sm text-muted">
                                    {hasActiveFilters ? "No geofences match your search or filter." : "No geofences found."}
                                </p>
                                {hasActiveFilters && (
                                    <button
                                        onClick={clearFilters}
                                        className="text-primary cursor-pointer text-sm font-semibold hover:underline"
                                    >
                                        Clear filters
                                    </button>
                                )}
                            </div>
                        )}

                        {filtered.map((g) => (
                            <div
                                key={g._id}
                                className="group bg-surface border border-border rounded-2xl p-4 flex items-start gap-3 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-150"
                            >
                                <div
                                    className="w-11 h-11 rounded-xl grid place-items-center shrink-0 ring-1 ring-inset"
                                    style={{
                                        background: `${TYPE_COLOR[g.type]}1A`,
                                        color: TYPE_COLOR[g.type],
                                        boxShadow: `inset 0 0 0 1px ${TYPE_COLOR[g.type]}33`,
                                    }}
                                >
                                    <i className={`fas ${TYPE_ICON[g.type]} text-sm`}></i>
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <b className="text-foreground truncate text-[15px]">{g.name}</b>
                                        {g.isAutoGenerated && (
                                            <span className="text-[10px] font-bold uppercase tracking-wide text-muted bg-background border border-border rounded-full px-2 py-0.5">
                                                Auto
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                                        {g.kind === "corridor" ? (
                                            <>
                                                <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
                                                    {g.corridorWidthM} m wide
                                                </span>
                                                <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
                                                    {g.routePath?.coordinates.length || 0} road points
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5 capitalize">
                                                    {g.type}
                                                </span>
                                                <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
                                                    {g.radiusM} m radius
                                                </span>
                                                {g.activeHours && (
                                                    <span className="text-[11px] font-medium text-muted bg-background border border-border rounded-full px-2 py-0.5">
                                                        {g.activeHours.start}–{g.activeHours.end}
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </div>

                                    {g?.mapsUrl && (
                                        <a
                                            href={g.mapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-xs cursor-pointer text-primary hover:underline mt-2"
                                        >
                                            <i className="fas fa-arrow-up-right-from-square text-[10px]"></i>
                                            Open in Google Maps
                                        </a>
                                    )}
                                </div>

                                {canModify && !g.isAutoGenerated && (
                                    <div className="flex items-center gap-1 shrink-0">
                                        <Button
                                            variant="secondary"
                                            size="icon"
                                            onClick={() => openEditForm(g)}
                                            className="rounded-full text-muted hover:text-foreground"
                                            title="Edit"
                                        >
                                            <i className="fas fa-pen text-xs"></i>
                                        </Button>
                                        <Button
                                            variant="danger"
                                            size="icon"
                                            onClick={() => handleDelete(g)}
                                            className="rounded-full text-muted hover:text-danger"
                                            title="Delete"
                                        >
                                            <i className="fas fa-trash text-xs"></i>
                                        </Button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* ---------------- Create / Edit side modal ---------------- */}
                <SideModal
                    isOpen={isModalOpen}
                    onClose={closeForm}
                    title={editing ? "Edit Geofence" : "Add Place"}
                    width="w-full sm:w-[600px] md:w-[760px]"
                    actions={
                        editing && !editing.isAutoGenerated ? (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(editing)}
                                className="rounded-full text-muted hover:text-danger"
                                title="Deactivate"
                            >
                                <i className="fa-solid fa-trash text-sm"></i>
                            </Button>
                        ) : undefined
                    }
                >
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!editing && (
                            <div>
                                <Label htmlFor="geofenceKind" isRequired>Type</Label>
                                <div id="geofenceKind" className="flex gap-2 mt-1">
                                    <Button
                                        type="button"
                                        variant={form.kind === "point" ? "primary" : "outline"}
                                        onClick={() => setForm((f) => ({ ...f, kind: "point" }))}
                                        className="flex-1"
                                    >
                                        📍 Place
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={form.kind === "corridor" ? "primary" : "outline"}
                                        onClick={() => setForm((f) => ({ ...f, kind: "corridor" }))}
                                        className="flex-1"
                                    >
                                        🧭 Route corridor
                                    </Button>
                                </div>
                            </div>
                        )}

                        <Input
                            id="geofenceName"
                            label="Name"
                            placeholder="e.g., Sri Murugan Auto Works"
                            value={form.name}
                            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                            required
                        />

                        {form.kind === "point" && (
                            <>
                                <div>
                                    <SearchSelect
                                        options={GEOFENCE_TYPES.filter((t) => t !== "Route stop").map((t) => ({
                                            value: t,
                                            label: t,
                                        }))}
                                        value={form.type}
                                        onChange={(data) => setForm((f) => ({ ...f, type: data.value as GeofenceType }))}
                                        placeholder="Select type"
                                        isClearable={false}
                                        label={"Location"}
                                    />
                                </div>

                                <Input
                                    id="geofenceMapsUrl"
                                    label="Google Maps link"
                                    placeholder="Paste the Google Maps URL for this place"
                                    leftIcon="fas fa-map-location-dot"
                                    value={form.mapsUrl}
                                    onChange={(e) => setForm((f) => ({ ...f, mapsUrl: e.target.value }))}
                                    required
                                />

                                <Input
                                    id="geofenceRadius"
                                    label="Radius in meters (optional)"
                                    type="number"
                                    placeholder={`Default for ${form.type}: ${DEFAULT_RADIUS_BY_TYPE[form.type] ?? "—"} m`}
                                    value={form.radiusM}
                                    onChange={(e) => setForm((f) => ({ ...f, radiusM: e.target.value }))}
                                />

                                <div>
                                    <label className="text-sm font-medium text-foreground mb-1 block">
                                        Linked route corridors
                                    </label>

                                    <SearchSelect
                                        options={corridorOptions
                                            .filter((c) => !form.linkedCorridorIds.includes(c._id))
                                            .map((c) => ({ value: c._id, label: c.name }))}
                                        value={null}
                                        placeholder="Search and select a corridor..."
                                        onChange={(data) => {
                                            const id = String(data.value);
                                            setForm((f) => ({ ...f, linkedCorridorIds: [...f.linkedCorridorIds, id] }));
                                            setFocusedCorridorId(id);
                                        }}
                                    />

                                    <div className="relative h-[320px] rounded-lg overflow-hidden border border-border mt-2">
                                        <Map
                                            defaultCenter={mapCenterLatLng}
                                            defaultZoom={13}
                                            gestureHandling="greedy"
                                            style={{ width: "100%", height: "100%" }}
                                        >
                                            <FlyToLocation target={pointSearchTarget} />

                                            {geofences
                                                .filter((g) => g.kind === "corridor")
                                                .map((c) => {
                                                    const path = (c.routePath?.coordinates || []).map(
                                                        ([lng, lat]) => toLatLng([lat, lng])
                                                    );
                                                    const selected = form.linkedCorridorIds.includes(c._id);
                                                    return (
                                                        <GPolyline
                                                            key={c._id}
                                                            path={path}
                                                            color={selected ? "#059669" : "#94A3B8"}
                                                            weight={selected ? 6 : 4}
                                                            opacity={selected ? 0.9 : 0.5}
                                                            onClick={() => {
                                                                setForm((f) => ({
                                                                    ...f,
                                                                    linkedCorridorIds: selected
                                                                        ? f.linkedCorridorIds.filter((id) => id !== c._id)
                                                                        : [...f.linkedCorridorIds, c._id],
                                                                }));
                                                                setFocusedCorridorId(selected ? null : c._id);
                                                            }}
                                                        />
                                                    );
                                                })}

                                            {focusedCorridorId &&
                                                (() => {
                                                    const c = geofences.find(
                                                        (g) => g._id === focusedCorridorId && g.kind === "corridor"
                                                    );
                                                    const path = (c?.routePath?.coordinates || []).map(
                                                        ([lng, lat]) => toLatLng([lat, lng])
                                                    );
                                                    return <FlyToPath path={path} />;
                                                })()}
                                        </Map>

                                        <MapSearchBox onSelect={(lat, lng) => setPointSearchTarget([lat, lng])} />
                                    </div>

                                    {form.linkedCorridorIds.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {form.linkedCorridorIds.map((id) => {
                                                const c = corridorOptions.find((opt: any) => opt._id === id);
                                                return (
                                                    <span
                                                        key={id}
                                                        onClick={() => setFocusedCorridorId(id)}
                                                        className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full cursor-pointer"
                                                    >
                                                        {c?.name || id}
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setForm((f) => ({
                                                                    ...f,
                                                                    linkedCorridorIds: f.linkedCorridorIds.filter((x) => x !== id),
                                                                }));
                                                                if (focusedCorridorId === id) setFocusedCorridorId(null);
                                                            }}
                                                            className="hover:text-danger"
                                                            title="Remove"
                                                        >
                                                            <i className="fas fa-xmark text-[10px]"></i>
                                                        </button>
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {form.kind === "corridor" && (
                            <>
                                <div>
                                    <label className="text-sm font-medium text-foreground mb-1 block">
                                        Click the start point, then the end point (add extra clicks only if the route must pass through specific stops). The road in between is filled in automatically.
                                    </label>
                                    <div className="h-[320px] rounded-lg overflow-hidden border border-border relative">
                                        <Map
                                            defaultCenter={mapCenterLatLng}
                                            defaultZoom={13}
                                            gestureHandling="greedy"
                                            style={{ width: "100%", height: "100%" }}
                                        >
                                            <FlyToLocation target={corridorSearchTarget} />

                                            <MapClickCapture
                                                onPick={(latlng) =>
                                                    setForm((f) => ({ ...f, routeClickedPoints: [...f.routeClickedPoints, latlng] }))
                                                }
                                            />

                                            {form.routeComputedPath.length > 1 && (
                                                <GPolyline
                                                    path={form.routeComputedPath.map(toLatLng)}
                                                    color="#7C3AED"
                                                    weight={5}
                                                    opacity={0.9}
                                                />
                                            )}

                                            {form.routeClickedPoints.map((p, i) => (
                                                // <GMarker
                                                //     key={i}
                                                //     position={toLatLng(p)}
                                                //     draggable
                                                //     icon={markerIcon(
                                                //         i === 0
                                                //             ? "#059669"
                                                //             : i === form.routeClickedPoints.length - 1
                                                //                 ? "#E11D48"
                                                //                 : "#7C3AED"
                                                //     )}
                                                //     onDragEnd={(lat, lng) => {
                                                //         setForm((f) => {
                                                //             const next = [...f.routeClickedPoints];
                                                //             next[i] = [lat, lng];
                                                //             return { ...f, routeClickedPoints: next };
                                                //         });
                                                //     }}
                                                // >

                                                <GMarker
                                                    key={i}
                                                    position={toLatLng(p)}
                                                    draggable
                                                    color={
                                                        i === 0
                                                            ? "#059669"
                                                            : i === form.routeClickedPoints.length - 1
                                                                ? "#E11D48"
                                                                : "#7C3AED"
                                                    }
                                                    onDragEnd={(lat, lng) => {
                                                        setForm((f) => {
                                                            const next = [...f.routeClickedPoints];
                                                            next[i] = [lat, lng];
                                                            return { ...f, routeClickedPoints: next };
                                                        });
                                                    }}
                                                >
                                                    <div className="text-xs space-y-1.5 min-w-[120px]">
                                                        <div className="font-semibold text-foreground">
                                                            {i === 0
                                                                ? "Start point"
                                                                : i === form.routeClickedPoints.length - 1
                                                                    ? "End point"
                                                                    : `Waypoint ${i}`}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setForm((f) => ({
                                                                    ...f,
                                                                    routeClickedPoints: f.routeClickedPoints.filter((_, idx) => idx !== i),
                                                                }))
                                                            }
                                                            className="text-danger hover:underline font-medium"
                                                        >
                                                            <i className="fas fa-trash text-[10px] mr-1"></i>
                                                            Delete this point
                                                        </button>
                                                    </div>
                                                </GMarker>
                                            ))}
                                        </Map>

                                        <MapSearchBox onSelect={(lat, lng) => setCorridorSearchTarget([lat, lng])} />

                                        {routeLoading && (
                                            <div className="absolute top-2 right-2 bg-surface border border-border rounded-lg px-2 py-1 text-xs text-muted shadow">
                                                Finding road route...
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex justify-between items-center mt-1">
                                        <span className="text-xs text-muted">
                                            {form.routeClickedPoints.length} waypoint(s) · {form.routeComputedPath.length} road points mapped
                                        </span>
                                        {form.routeClickedPoints.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setForm((f) => ({ ...f, routeClickedPoints: f.routeClickedPoints.slice(0, -1) }))}
                                                className="text-xs text-danger hover:underline"
                                            >
                                                Undo last point
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <Input
                                    id="corridorWidth"
                                    label="Corridor width in meters"
                                    type="number"
                                    placeholder="e.g., 120"
                                    value={form.corridorWidthM}
                                    onChange={(e) => setForm((f) => ({ ...f, corridorWidthM: e.target.value }))}
                                    required
                                />
                            </>
                        )}

                        {form.type === "Approved halt (meal)" && (
                            <div className="grid grid-cols-2 gap-3">
                                <Input
                                    id="activeHoursStart"
                                    label="Active from"
                                    type="time"
                                    value={form.activeHoursStart}
                                    onChange={(e) => setForm((f) => ({ ...f, activeHoursStart: e.target.value }))}
                                />
                                <Input
                                    id="activeHoursEnd"
                                    label="Active until"
                                    type="time"
                                    value={form.activeHoursEnd}
                                    onChange={(e) => setForm((f) => ({ ...f, activeHoursEnd: e.target.value }))}
                                />
                            </div>
                        )}

                        {editing && (
                            <label className="flex items-center gap-2 text-sm text-foreground">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                                />
                                Active
                            </label>
                        )}

                        {formError && (
                            <div className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg px-3 py-2">
                                {formError}
                            </div>
                        )}

                        <div className="flex gap-3 pt-2">
                            <Button type="button" variant="outline" onClick={closeForm} className="flex-1">
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={saving}
                                leftIcon={saving ? "fas fa-spinner fa-spin" : "fas fa-check"}
                                className="flex-1"
                            >
                                {saving ? "Saving..." : editing ? "Save changes" : "Create"}
                            </Button>
                        </div>
                    </form>
                </SideModal>

                {/* ---------------- Toast ---------------- */}
                {toast && (
                    <div
                        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium text-inverse ${toast.tone === "success" ? "bg-foreground" : "bg-danger"
                            }`}
                    >
                        {toast.msg}
                    </div>
                )}
            </main>
        </APIProvider >
    );
}