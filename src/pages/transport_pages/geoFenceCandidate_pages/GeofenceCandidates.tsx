// // pages/transport/geofence/GeofenceCandidates.tsx
// import { useEffect, useMemo, useRef, useState } from "react";
// import { MapContainer, TileLayer, Marker, Polyline, Circle, useMap } from "react-leaflet";
// import L from "leaflet";
// import { useAddGeofenceFromCandidate, useGetAllGeofenceCandidates, useGetGeofenceCandidateById, type GeofenceCandidateStatus, type IGeofenceCandidate } from "../../../api_services/transport_api/geoFenceCandidateApi";
// import type { GeofenceType } from "../../../api_services/transport_api/geoFenceApi";
// import { useTripLocationHistory } from "../../../api_services/transport_api/locationLogApi";
// import { GEOFENCE_TYPES } from "../geoFence_pages/GeoFence";
// import { SearchSelect } from "../../../shared/ui/SearchSelect";
// import { endIcon, startIcon } from "../busTracker_pages/TripRouteHistoryPlayerMap";
// import { Button } from "../../../shared/ui/Button";
// import { useAuthData } from "../../../hooks/useAuthData";


// const STATUS_OPTIONS: { value: GeofenceCandidateStatus | "all"; label: string }[] = [
//     { value: "all", label: "All statuses" },
//     { value: "awaiting_recurrence", label: "Awaiting recurrence" },
//     { value: "pending", label: "Pending" },
//     { value: "approved", label: "Approved" },
//     { value: "rejected", label: "Rejected" },
// ];


// const movingIcon = L.divIcon({
//     className: "",
//     html: `<div style="width:16px;height:16px;border-radius:50%;background:#4F46E5;border:3px solid #fff;box-shadow:0 0 0 2px #4F46E5"></div>`,
//     iconSize: [16, 16],
//     iconAnchor: [8, 8],
// });

// function FitBounds({ positions }: { positions: [number, number][] }) {
//     const map = useMap();
//     useEffect(() => {
//         if (!positions.length) return;
//         if (positions.length === 1) map.setView(positions[0], 16);
//         else map.fitBounds(L.latLngBounds(positions), { padding: [30, 30] });
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [JSON.stringify(positions)]);
//     return null;
// }

// function pointAt(path: [number, number][], pct: number): [number, number] {
//     if (!path.length) return [0, 0];
//     if (path.length === 1) return path[0];
//     const totalSegs = path.length - 1;
//     const pos = (pct / 100) * totalSegs;
//     const i = Math.min(totalSegs - 1, Math.floor(pos));
//     const t = pos - i;
//     const [lat1, lng1] = path[i];
//     const [lat2, lng2] = path[i + 1];
//     return [lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t];
// }

// export default function GeofenceCandidatesPage() {
//     const { schoolId } = useAuthData();
//     // const canModify = checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"], { silent: true });

//     const [statusFilter, setStatusFilter] = useState<GeofenceCandidateStatus | "all">("pending");
//     const [selectedId, setSelectedId] = useState<string | null>(null);
//     const [approveType, setApproveType] = useState<GeofenceType | "">("");
//     const [approveName, setApproveName] = useState("");
//     const [sliderPct, setSliderPct] = useState(100);
//     const [playing, setPlaying] = useState(false);
//     const playTimer = useRef<ReturnType<typeof setInterval> | null>(null);

//     const { data: candidates = [], isLoading: listLoading, isError: listError } = useGetAllGeofenceCandidates(
//         schoolId!,
//         statusFilter === "all" ? undefined : { status: statusFilter }
//     );

//     const { data: candidate, isLoading: detailLoading, isError: detailError } = useGetGeofenceCandidateById(selectedId || "");
//     const addGeofence = useAddGeofenceFromCandidate();

//     const latestTripId = useMemo(() => {
//         if (!candidate?.tripIds?.length) return "";
//         const last = candidate.tripIds[candidate.tripIds.length - 1] as any;
//         return typeof last === "string" ? last : last?._id || "";
//     }, [candidate]);

//     const { data: tripHistory } = useTripLocationHistory(schoolId!, latestTripId);

//     // path for the map: prefer the real ping trail for the trip, fall back to the candidate's own stored geometry
//     const path: [number, number][] = useMemo(() => {
//         if (!candidate) return [];
//         if (candidate.kind === "corridor") {
//             const pinged = tripHistory?.data?.route as { lat: number; lng: number }[] | undefined;
//             if (pinged?.length) return pinged.map((p) => [p.lat, p.lng]);
//             return (candidate.routePath?.coordinates || []).map(([lng, lat]) => [lat, lng]);
//         }
//         if (candidate.location) {
//             const [lng, lat] = candidate.location.coordinates;
//             return [[lat, lng]];
//         }
//         return [];
//     }, [candidate, tripHistory]);

//     const isCorridor = candidate?.kind === "corridor";

//     useEffect(() => {
//         setSliderPct(100);
//         setPlaying(false);
//         if (playTimer.current) clearInterval(playTimer.current);
//     }, [selectedId]);

//     useEffect(() => {
//         if (!playing) return;
//         setSliderPct(0);
//         playTimer.current = setInterval(() => {
//             setSliderPct((p) => {
//                 if (p >= 100) {
//                     if (playTimer.current) clearInterval(playTimer.current);
//                     setPlaying(false);
//                     return 100;
//                 }
//                 return p + 2;
//             });
//         }, 60);
//         return () => { if (playTimer.current) clearInterval(playTimer.current); };
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [playing]);

//     const typeOptions = isCorridor ? [{ value: "Route corridor", label: "Route corridor" }] : GEOFENCE_TYPES.map((t) => ({ value: t, label: t }));

//     const handleApprove = () => {
//         if (!candidate || !approveType) return;
//         addGeofence.mutate(
//             { id: candidate._id, type: approveType as GeofenceType, name: approveName || undefined },
//             { onSuccess: () => { setSelectedId(null); setApproveType(""); setApproveName(""); } }
//         );
//     };

//     const pointCount = candidates.filter((c) => c.kind === "point").length;
//     const corridorCount = candidates.filter((c) => c.kind === "corridor").length;

//     return (
//         <main className="p-2 space-y-4 bg-background h-full">
//             <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-1.5 mb-2 border-b-2 border-border">
//                 <div>
//                     <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
//                         <i className="fas fa-route text-primary"></i>
//                         Unlisted Stops & Routes
//                     </h1>
//                     <p className="text-sm text-muted mt-1">
//                         Unrecognised stops and routes the system has spotted. Review the travelled path and add it as a geofence before the system asks.
//                     </p>
//                 </div>

//                 <div className="w-full sm:w-56">
//                     <SearchSelect
//                         options={STATUS_OPTIONS}
//                         value={statusFilter}
//                         onChange={(d) => setStatusFilter(d.value as GeofenceCandidateStatus | "all")}
//                         placeholder="Filter by status"
//                     />
//                 </div>
//             </header>

//             <div className="grid grid-cols-10 gap-4 h-[calc(100vh-200px)]">
//                 {/* LEFT 70%: MAP */}
//                 <div className="col-span-10 lg:col-span-7 bg-surface border border-border rounded-xl p-3 flex flex-col">
//                     <div className="flex-1 rounded-lg overflow-hidden min-h-[320px]">
//                         {!candidate ? (
//                             <div className="h-full flex items-center justify-center text-muted text-sm">
//                                 Select a candidate on the right to see its travelled route.
//                             </div>
//                         ) : detailLoading ? (
//                             <div className="h-full flex items-center justify-center text-muted text-sm">Loading route…</div>
//                         ) : detailError ? (
//                             <div className="h-full flex items-center justify-center text-danger text-sm">Could not load this candidate.</div>
//                         ) : (
//                             <MapContainer center={path[0] || [13.08, 80.27]} zoom={15} style={{ height: "100%", width: "100%" }}>
//                                 <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
//                                 <FitBounds positions={path} />
//                                 {isCorridor && path.length > 1 && (
//                                     <>
//                                         <Polyline positions={path} pathOptions={{ color: "#4F46E5", weight: 5 }} />
//                                         <Marker position={path[0]} icon={startIcon} />
//                                         <Marker position={path[path.length - 1]} icon={endIcon} />
//                                         <Marker position={pointAt(path, sliderPct)} icon={movingIcon} />
//                                     </>
//                                 )}
//                                 {!isCorridor && path.length === 1 && (
//                                     <>
//                                         <Marker position={path[0]} icon={startIcon} />
//                                         <Circle center={path[0]} radius={candidate.radiusM || 75} pathOptions={{ color: "#059669", fillOpacity: 0.12 }} />
//                                     </>
//                                 )}
//                             </MapContainer>
//                         )}
//                     </div>

//                     {isCorridor && path.length > 1 && (
//                         <div className="pt-3 space-y-2">
//                             <input
//                                 type="range" min={0} max={100} value={sliderPct}
//                                 onChange={(e) => { setPlaying(false); setSliderPct(+e.target.value); }}
//                                 className="w-full accent-primary"
//                             />
//                             <div className="flex items-center gap-3">
//                                 <Button variant="primary" leftIcon={playing ? "fas fa-pause" : "fas fa-play"} onClick={() => setPlaying((p) => !p)}>
//                                     {playing ? "Pause" : "Play"}
//                                 </Button>
//                                 <span className="text-xs text-muted">{sliderPct}% of the travelled path</span>
//                             </div>
//                         </div>
//                     )}

//                     {candidate && candidate.status !== "approved" && (
//                         <div className="mt-3 pt-3 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
//                             <div className="flex-1">
//                                 <label className="text-xs font-semibold text-muted">Add as</label>
//                                 <SearchSelect
//                                     options={typeOptions}
//                                     value={approveType}
//                                     onChange={(d) => setApproveType(d.value as GeofenceType)}
//                                     placeholder="Select geofence type"
//                                 />
//                             </div>
//                             <div className="flex-1">
//                                 <label className="text-xs font-semibold text-muted">Name (optional)</label>
//                                 <input
//                                     className="w-full border border-border rounded-lg px-3 py-2 bg-background text-sm"
//                                     value={approveName}
//                                     placeholder={candidate.suggestedName || (isCorridor ? "Unnamed route" : "Unnamed stop")}
//                                     onChange={(e) => setApproveName(e.target.value)}
//                                 />
//                             </div>
//                             <Button
//                                 variant="primary" leftIcon="fas fa-plus"
//                                 disabled={!approveType || addGeofence.isPending}
//                                 onClick={handleApprove}
//                             >
//                                 {addGeofence.isPending ? "Adding…" : "Add as Geofence"}
//                             </Button>
//                         </div>
//                     )}
//                 </div>

//                 {/* RIGHT 30%: LIST */}
//                 <div className="col-span-10 lg:col-span-3 bg-surface border border-border rounded-xl p-3 flex flex-col">
//                     <div className="pb-2 mb-2 border-b border-border">
//                         <div className="text-sm font-bold text-foreground">{candidates.length} candidates</div>
//                         <div className="text-xs text-muted">{pointCount} stops · {corridorCount} routes</div>
//                     </div>

//                     <div className="flex-1 overflow-y-auto space-y-2">
//                         {listLoading && <div className="text-sm text-muted">Loading…</div>}
//                         {listError && <div className="text-sm text-danger">Could not load candidates.</div>}
//                         {!listLoading && !candidates.length && <div className="text-sm text-muted">Nothing here. 🎉</div>}

//                         {candidates.map((c: IGeofenceCandidate) => (
//                             <button
//                                 key={c._id}
//                                 onClick={() => setSelectedId(c._id)}
//                                 className={`w-full text-left rounded-lg border px-3 py-2 transition ${selectedId === c._id ? "border-primary bg-primary-soft" : "border-border hover:bg-background"
//                                     }`}
//                             >
//                                 <div className="flex items-center justify-between gap-2">
//                                     <span className="text-sm font-semibold text-foreground flex items-center gap-2">
//                                         <i className={`fas ${c.kind === "corridor" ? "fa-route" : "fa-location-dot"} text-primary text-xs`}></i>
//                                         {c.suggestedName || (c.kind === "corridor" ? "Unnamed route" : "Unnamed stop")}
//                                     </span>
//                                     <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-background text-muted">{c.occurrenceCount}×</span>
//                                 </div>
//                                 <div className="text-xs text-muted mt-1 capitalize">{c.status.replace("_", " ")}</div>
//                             </button>
//                         ))}
//                     </div>
//                 </div>
//             </div>
//         </main>
//     );
// }


// pages/transport/geofence/GeofenceCandidates.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import { useAddGeofenceFromCandidate, useGetAllGeofenceCandidates, useGetGeofenceCandidateById, type GeofenceCandidateStatus, type IGeofenceCandidate } from "../../../api_services/transport_api/geoFenceCandidateApi";
import type { GeofenceType } from "../../../api_services/transport_api/geoFenceApi";
import { useTripLocationHistory } from "../../../api_services/transport_api/locationLogApi";
import { GEOFENCE_TYPES } from "../geoFence_pages/GeoFence";
import { SearchSelect } from "../../../shared/ui/SearchSelect";
import { endIcon, startIcon } from "../busTracker_pages/TripRouteHistoryPlayerMap";
import { Button } from "../../../shared/ui/Button";
import { useAuthData } from "../../../hooks/useAuthData";
import { toast } from "../../../shared/ui/ToastContext";
// import { checkPermission } from "../../../utils/utils";

const STATUS_OPTIONS: { value: GeofenceCandidateStatus | "all"; label: string }[] = [
    { value: "all", label: "All statuses" },
    { value: "awaiting_recurrence", label: "Awaiting recurrence" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
];

// const POINT_TYPES: GeofenceType[] = ["School", "Depot", "Workshop", "Fuel pump", "Route stop", "Approved halt (meal)", "Home"];

const movingIcon = L.divIcon({
    className: "",
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#4F46E5;border:3px solid #fff;box-shadow:0 0 0 2px #4F46E5"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
});

function pointLatLng(c: IGeofenceCandidate): [number, number] | null {
    if (!c.location) return null;
    const [lng, lat] = c.location.coordinates;
    return [lat, lng];
}
function corridorPath(c: IGeofenceCandidate): [number, number][] {
    if (!c.routePath?.coordinates?.length) return [];
    return c.routePath.coordinates.map(([lng, lat]) => [lat, lng]);
}

function FitBounds({ positions }: { positions: [number, number][] }) {
    const map = useMap();
    useEffect(() => {
        if (!positions.length) return;
        if (positions.length === 1) map.setView(positions[0], 16);
        else map.fitBounds(L.latLngBounds(positions), { padding: [30, 30] });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [JSON.stringify(positions)]);
    return null;
}

function pointAt(path: [number, number][], pct: number): [number, number] {
    if (!path.length) return [0, 0];
    if (path.length === 1) return path[0];
    const totalSegs = path.length - 1;
    const pos = (pct / 100) * totalSegs;
    const i = Math.min(totalSegs - 1, Math.floor(pos));
    const t = pos - i;
    const [lat1, lng1] = path[i];
    const [lat2, lng2] = path[i + 1];
    return [lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t];
}


const ROUTE_COLORS = ["#4F46E5", "#059669", "#D97706", "#DB2777", "#0D9488", "#7C3AED", "#EA580C", "#0284C7", "#CA8A04", "#E11D48"];
const colorFor = (i: number) => ROUTE_COLORS[i % ROUTE_COLORS.length];

const STATUS_LABEL: Record<GeofenceCandidateStatus, string> = {
    awaiting_recurrence: "Awaiting recurrence",
    pending: "Pending review",
    approved: "Approved",
    rejected: "Rejected",
};

const STATUS_DOT: Record<GeofenceCandidateStatus, string> = {
    awaiting_recurrence: "bg-transparent border-2 border-warning",
    pending: "bg-warning",
    approved: "bg-success",
    rejected: "bg-danger",
};

const STATUS_CARD_BORDER: Record<GeofenceCandidateStatus, string> = {
    awaiting_recurrence: "border-warning/40",
    pending: "border-warning/40",
    approved: "border-success/40",
    rejected: "border-danger/40",
};

const STATUS_ICON_BG: Record<GeofenceCandidateStatus, string> = {
    awaiting_recurrence: "bg-warning/10 text-warning",
    pending: "bg-warning/15 text-warning",
    approved: "bg-success/15 text-success",
    rejected: "bg-danger/15 text-danger",
};

export default function GeofenceCandidatesPage() {
    const { schoolId } = useAuthData();
    // const canModify = checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

    const [statusFilter, setStatusFilter] = useState<GeofenceCandidateStatus | "all">("all");
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [sliderPct, setSliderPct] = useState(100);
    const [playing, setPlaying] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [approveType, setApproveType] = useState<GeofenceType | "">("");
    const [approveName, setApproveName] = useState("");
    const playTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    const { data: candidates = [], isLoading: listLoading, isError: listError } = useGetAllGeofenceCandidates(
        schoolId!,
        statusFilter === "all" ? undefined : { status: statusFilter }
    );
    // console.log(candidates.map(c => ({ id: c._id, schoolId: c.schoolId, path: c.kind === 'corridor' ? corridorPath(c) : pointLatLng(c) })));

    // console.log(candidates.map(c => ({ id: c._id, path: c.kind === 'corridor' ? corridorPath(c) : pointLatLng(c) })));
    const { data: selectedDetail, isLoading: detailLoading } = useGetGeofenceCandidateById(selectedId || "");
    const addGeofence = useAddGeofenceFromCandidate();

    const selected = selectedDetail || candidates.find((c) => c._id === selectedId) || null;
    const isCorridor = selected?.kind === "corridor";

    const latestTripId = useMemo(() => {
        if (!selected?.tripIds?.length) return "";
        const last = selected.tripIds[selected.tripIds.length - 1] as any;
        return typeof last === "string" ? last : last?._id || "";
    }, [selected]);

    const { data: tripHistory } = useTripLocationHistory(schoolId!, isCorridor ? latestTripId : "");

    // the selected candidate's own travelled path — real pings if we have them, else its stored estimate
    const selectedPath: [number, number][] = useMemo(() => {
        if (!selected) return [];
        if (selected.kind === "corridor") {
            const pinged = tripHistory?.data?.route as { lat: number; lng: number }[] | undefined;
            if (pinged?.length) return pinged.map((p) => [p.lat, p.lng]);
            return corridorPath(selected);
        }
        const p = pointLatLng(selected);
        return p ? [p] : [];
    }, [selected, tripHistory]);

    // every other candidate, drawn faded in the background so nothing disappears on selection
    // const otherCandidates = useMemo(() => candidates.filter((c) => c._id !== selectedId), [candidates, selectedId]);

    const allBoundsPositions: [number, number][] = useMemo(() => {
        const pts: [number, number][] = [];
        candidates.forEach((c) => {
            if (c.kind === "point") { const p = pointLatLng(c); if (p) pts.push(p); }
            else pts.push(...corridorPath(c));
        });
        return pts;
    }, [candidates]);

    useEffect(() => {
        setSliderPct(100);
        setPlaying(false);
        if (playTimer.current) clearInterval(playTimer.current);
    }, [selectedId]);

    useEffect(() => {
        if (!playing) return;
        setSliderPct(0);
        playTimer.current = setInterval(() => {
            setSliderPct((p) => {
                if (p >= 100) {
                    if (playTimer.current) clearInterval(playTimer.current);
                    setPlaying(false);
                    return 100;
                }
                return p + 2;
            });
        }, 60);
        return () => { if (playTimer.current) clearInterval(playTimer.current); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [playing]);

    const typeOptions = isCorridor ? [{ value: "Route corridor", label: "Route corridor" }] : GEOFENCE_TYPES.map((t) => ({ value: t, label: t }));

    const openAddModal = () => {
        setApproveType(isCorridor ? "Route corridor" : "");
        setApproveName("");
        setShowAddModal(true);
    };

    // const handleApprove = () => {
    //     if (!selected || !approveType) return;
    //     addGeofence.mutate(
    //         { id: selected._id, type: approveType as GeofenceType, name: approveName || undefined },
    //         { onSuccess: () => { setShowAddModal(false); setSelectedId(null); } }
    //     );
    // };

    const handleApprove = async () => {
        if (!selected || !approveType) return;
        try {
            await addGeofence.mutateAsync(
                { id: selected._id, type: approveType as GeofenceType, name: approveName || undefined }
            );
            toast.success("Geofence approved!");
            setShowAddModal(false);
            setSelectedId(null);
        } catch (error: any) {
            toast.error(error.message || "Failed to approve geofence");
        }
    };

    const pointCount = candidates.filter((c) => c.kind === "point").length;
    const corridorCount = candidates.filter((c) => c.kind === "corridor").length;


    function candidateLabel(c: IGeofenceCandidate): string {
        const prefix = c.kind === "corridor" ? "Route" : "Stop";
        const code = c._id.slice(-4).toUpperCase();
        return `${prefix} ${code}`;
    }




    function haversineKm(a: [number, number], b: [number, number]): number {
        const R = 6371, toRad = (d: number) => (d * Math.PI) / 180;
        const dLat = toRad(b[0] - a[0]), dLng = toRad(b[1] - a[1]);
        const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(x));
    }

    // points in the same neighbourhood as the busiest cluster (default: 50 km radius)
    function largestCluster(points: [number, number][], radiusKm = 50): [number, number][] {
        if (points.length < 2) return points;
        let best: [number, number][] = [points[0]];
        for (const p of points) {
            const near = points.filter((q) => haversineKm(p, q) <= radiusKm);
            if (near.length > best.length) best = near;
        }
        return best;
    }

    const clusterPositions = useMemo(() => largestCluster(allBoundsPositions), [allBoundsPositions]);

    const defaultCenter: [number, number] | null = useMemo(() => {
        if (!clusterPositions.length) return null;
        const lat = clusterPositions.reduce((s, p) => s + p[0], 0) / clusterPositions.length;
        const lng = clusterPositions.reduce((s, p) => s + p[1], 0) / clusterPositions.length;
        return [lat, lng];
    }, [clusterPositions]);

    return (
        <main className="p-2 space-y-2 bg-background h-full">

            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-1.5 mb-2 border-b-2 border-border">
                <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-map-location-dot text-primary"></i>
                        Spotted Places & Routes
                    </h1>
                    <p className="text-sm text-muted mt-1">
                        Places and paths your buses have visited that aren't registered yet — review and add them.
                    </p>
                </div>

                <div className="w-full sm:w-56">
                    <SearchSelect
                        options={STATUS_OPTIONS}
                        value={statusFilter}
                        onChange={(d) => setStatusFilter(d.value as GeofenceCandidateStatus | "all")}
                        placeholder="Filter by status"
                    />
                </div>
            </header>

            {/* <div className="grid grid-cols-10 gap-4 h-[calc(100vh-200px)]"> */}
            {/* <div className="grid grid-cols-10 gap-4 flex-1 min-h-0"> */}
            <div className="grid grid-cols-10 h-full gap-4">
                {/* LEFT 70%: MAP */}
                {/* <div className="col-span-10 lg:col-span-7 bg-surface border border-border rounded-xl p-3 flex flex-col"> */}
                <div className="col-span-10 h-full max-h-[75%] lg:col-span-7 bg-surface border border-border rounded-xl shadow-sm">

                    {/* toolbar sits above the map, not below it */}
                    {/* <div className="flex items-center justify-between gap-3 pb-2 mb-2 border-b border-border min-h-[36px]"> */}

                    <div className="flex items-center justify-between gap-3 p-3 border-b border-border min-h-[48px]">

                        {selected ? (
                            <div className="flex items-center gap-2 min-w-0">
                                <i className={`fas ${isCorridor ? "fa-route" : "fa-location-dot"} text-primary text-sm`}></i>
                                <span className="text-sm font-semibold text-foreground truncate">
                                    {/* {selected.suggestedName || (isCorridor ? "Unnamed route" : "Unnamed stop")} */}
                                    <span className="truncate">{candidateLabel(selected)}</span>
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-background text-muted capitalize shrink-0">
                                    {selected.status.replace("_", " ")}
                                </span>
                            </div>
                        ) : (
                            <span className="text-sm text-muted">Select a place or route on the right to view it closely.</span>
                        )}

                        {selected && selected.status !== "approved" && (
                            <Button variant="primary" leftIcon="fas fa-plus" onClick={openAddModal} className="shrink-0">
                                Add as Geofence
                            </Button>
                        )}

                        {selected && selected.status === "approved" && (
                            <span className="text-xs font-semibold text-success shrink-0"><i className="fas fa-circle-check mr-1"></i>Already added</span>
                        )}
                    </div>

                    {/* <div className="flex-1 rounded-lg overflow-hidden min-h-[320px]"> */}
                    <div className="h-full rounded-b-xl overflow-hidden">

                        {listLoading ? (
                            <div className="h-full flex items-center justify-center text-muted text-sm">Loading…</div>
                            // ) : !candidates.length ? (
                        ) : !candidates.length || !defaultCenter ? (

                            <div className="h-full flex items-center justify-center text-muted text-sm">Nothing spotted yet. 🎉</div>
                        ) : (
                            // <MapContainer center={allBoundsPositions[0] || [13.08, 80.27]} zoom={14} style={{ height: "100%", width: "100%" }}>
                            <MapContainer key={schoolId} center={defaultCenter} zoom={13} style={{ height: "100%", width: "100%" }}>
                                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                {/* <FitBounds positions={selected ? selectedPath : allBoundsPositions} /> */}
                                <FitBounds positions={selected ? selectedPath : clusterPositions} />




                                {candidates.map((c, i) => {
                                    const isSel = c._id === selectedId;
                                    const color = colorFor(i);
                                    if (c.kind === "corridor") {
                                        const p = corridorPath(c);
                                        if (p.length < 2) return null;
                                        return (
                                            <g key={c._id}>
                                                <Polyline
                                                    positions={p}
                                                    pathOptions={{ color, weight: isSel ? 6 : 3, opacity: isSel ? 1 : 0.8 }}
                                                    eventHandlers={{ click: () => setSelectedId(c._id) }}
                                                />
                                                <Marker position={p[0]} icon={startIcon} eventHandlers={{ click: () => setSelectedId(c._id) }} />
                                                <Marker position={p[p.length - 1]} icon={endIcon} eventHandlers={{ click: () => setSelectedId(c._id) }} />
                                            </g>
                                        );
                                    }
                                    const p = pointLatLng(c);
                                    if (!p) return null;
                                    return (
                                        <g key={c._id}>
                                            <Circle
                                                center={p}
                                                radius={c.radiusM || 75}
                                                pathOptions={{ color, fillOpacity: isSel ? 0.3 : 0.15, opacity: isSel ? 1 : 0.8, weight: isSel ? 3 : 2 }}
                                                eventHandlers={{ click: () => setSelectedId(c._id) }}
                                            />
                                            <Marker position={p} icon={startIcon} eventHandlers={{ click: () => setSelectedId(c._id) }} />
                                        </g>
                                    );
                                })}

                                {/* only the live-position marker + player still depend on the selected candidate's detail fetch */}
                                {selected && isCorridor && selectedPath.length > 1 && (
                                    <Marker position={pointAt(selectedPath, sliderPct)} icon={movingIcon} />
                                )}
                            </MapContainer>
                        )}
                    </div>

                    {isCorridor && selectedPath.length > 1 && (
                        // <div className="pt-3 space-y-2">
                        <div className="p-3 border-t border-border space-y-2">

                            {detailLoading && <div className="text-xs text-muted">Loading travelled path…</div>}
                            <input
                                type="range" min={0} max={100} value={sliderPct}
                                onChange={(e) => { setPlaying(false); setSliderPct(+e.target.value); }}
                                className="w-full accent-primary"
                            />
                            <div className="flex items-center gap-3">
                                <Button variant="primary" leftIcon={playing ? "fas fa-pause" : "fas fa-play"} onClick={() => setPlaying((p) => !p)}>
                                    {playing ? "Pause" : "Play"}
                                </Button>
                                <span className="text-xs text-muted">{sliderPct}% of the travelled path</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* RIGHT 30%: LIST */}
                {/* <div className="col-span-10 h-[85%] lg:col-span-3 bg-surface border border-border rounded-xl p-3 flex flex-col">
                    <div className="pb-2 mb-2 border-b border-border">
                        <div className="text-sm font-bold text-foreground">{candidates.length} spotted</div>
                        <div className="text-xs text-muted">{pointCount} stops · {corridorCount} routes</div>
                    </div>

                    <div className="flex-1  overflow-scroll  overflow-y-auto space-y-2">
                        {listError && <div className="text-sm text-danger">Could not load the list.</div>}
                        {!listLoading && !candidates.length && <div className="text-sm text-muted">Nothing here. 🎉</div>}

                        {candidates.map((c: IGeofenceCandidate) => (
                            <button
                                key={c._id}
                                onClick={() => setSelectedId(c._id)}
                                className={`w-full cursor-pointer text-left rounded-lg border px-3 py-2 transition ${selectedId === c._id ? "border-primary bg-primary-soft" : "border-border hover:bg-background"
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-semibold text-foreground flex items-center gap-2 truncate">
                                        <i className={`fas ${c.kind === "corridor" ? "fa-route" : "fa-location-dot"} text-primary text-xs shrink-0`}></i>
                                        <span className="truncate">{candidateLabel(c)}</span>
                                    </span>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-background text-muted shrink-0">{c.occurrenceCount}×</span>
                                </div>
                                <div className="text-xs text-muted mt-1 capitalize">{c.status.replace("_", " ")}</div>
                            </button>
                        ))}
                    </div>
                </div> */}


                <div className="col-span-10 h-[85%] lg:col-span-3 bg-surface border border-border rounded-xl p-3 flex flex-col">
                    <div className="pb-2 mb-2 border-b border-border">
                        <div className="text-sm font-bold text-foreground">{candidates.length} spotted</div>
                        <div className="text-xs text-muted">{pointCount} stops · {corridorCount} routes</div>
                    </div>

                    <div className="flex-1  overflow-scroll  overflow-y-auto space-y-2">
                        {listError && <div className="text-sm text-danger">Could not load the list.</div>}
                        {!listLoading && !candidates.length && <div className="text-sm text-muted">Nothing here. 🎉</div>}

                        {candidates.map((c: IGeofenceCandidate) => {
                            const sel = selectedId === c._id;
                            // const status = STATUS_STYLE[c.status];
                            return (
                                <button
                                    key={c._id}
                                    onClick={() => setSelectedId(c._id)}
                                    className={`group w-full cursor-pointer text-left rounded-xl border p-3 flex items-start gap-3 shadow-sm transition-all duration-150 ${sel
                                        ? `${STATUS_CARD_BORDER[c.status]} bg-background shadow-md ring-1 ring-inset ${STATUS_CARD_BORDER[c.status]}`
                                        : `${STATUS_CARD_BORDER[c.status]} hover:shadow-md`
                                        }`}
                                >
                                    <div className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${STATUS_ICON_BG[c.status]}`}>
                                        <i className={`fas ${c.kind === "corridor" ? "fa-route" : "fa-location-dot"} text-sm`}></i>
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <b className="text-foreground truncate text-[14px]">{candidateLabel(c)}</b>
                                            <span className="text-[11px] font-semibold text-muted shrink-0">{c.occurrenceCount}×</span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <span className="flex items-center gap-1.5 text-[12px] text-muted">
                                                <span className={`w-2 h-2 rounded-full ${STATUS_DOT[c.status]}`}></span>
                                                {STATUS_LABEL[c.status]}
                                            </span>
                                            <span className="text-[11px] text-muted">·</span>
                                            <span className="text-[12px] text-muted capitalize">{c.kind === "corridor" ? "Route" : "Stop"}</span>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ADD AS GEOFENCE — centered popup, not buried below the map */}
            {showAddModal && selected && (
                <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
                    <div className="bg-surface rounded-xl shadow-xl w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-foreground">Add as Geofence</h3>
                        <p className="text-sm text-muted mt-1 mb-4">
                            Confirm the type for "{selected.suggestedName || (isCorridor ? "this route" : "this stop")}".
                        </p>

                        <div className="space-y-3">
                            <div>
                                <label className="text-xs font-semibold text-muted">Type</label>
                                <SearchSelect
                                    options={typeOptions}
                                    value={approveType}
                                    onChange={(d) => setApproveType(d.value as GeofenceType)}
                                    placeholder="Select geofence type"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted">Name (optional)</label>
                                <input
                                    className="w-full border border-border rounded-lg px-3 py-2 bg-background text-sm"
                                    value={approveName}
                                    // placeholder={selected.suggestedName || (isCorridor ? "Unnamed route" : "Unnamed stop")}
                                    placeholder={candidateLabel(selected)}
                                    onChange={(e) => setApproveName(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 mt-5">
                            <Button variant="ghost" onClick={() => setShowAddModal(false)}>Cancel</Button>
                            <Button
                                variant="primary"
                                disabled={!approveType || addGeofence.isPending}
                                onClick={handleApprove}
                            >
                                {addGeofence.isPending ? "Adding…" : "Confirm & Add"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}