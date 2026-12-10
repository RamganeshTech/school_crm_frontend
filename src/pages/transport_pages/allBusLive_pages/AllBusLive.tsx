// import { useEffect, useMemo, useRef, useState } from "react";
// import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
// import L from "leaflet";
// import "leaflet/dist/leaflet.css";

// import { useSocket } from "../../../lib/SocketContext";
// import { useGetTodaysAssignments } from "../../../api_services/transport_api/busAssignmentApi"; // 🔧 adjust to the actual hook's real path/name
// import { useAuthData } from "../../../hooks/useAuthData";

// /* ============================================================
//    Types
//    ============================================================ */
// interface LocationUpdatePayload {
//     busId: string;
//     tripId: string;
//     lat: number;
//     lng: number;
//     speed: number;
//     trackedKm: number;
//     timestamp: string;
// }

// interface BusLiveState {
//     lat: number;
//     lng: number;
//     speed: number;
//     trackedKm: number;
//     tripId: string;
//     lastUpdatedAt: number; // Date.now() of last ping received
// }
// interface ITodaysAssignmentRow {
//     busId: string;
//     busNumber: string | null;
//     registrationNo: string | null;
//     userId: string | null;
//     driverName: string | null;
//     driverPhone: string | null;
//     assignmentType: "default" | "self_switch" | "substitute" | "unassigned";
//     assignmentId: string | null;
//     validTo: string | null;
// }

// type FleetRow = ITodaysAssignmentRow & { live?: BusLiveState };

// /* ============================================================
//    Config
//    ============================================================ */
// const STALE_AFTER_MS = 90 * 1000; // no ping in 90s → treat as offline, not "on trip"
// const FALLBACK_CENTER: [number, number] = [13.0827, 80.2707];

// function busIcon(color: string) {
//     return L.divIcon({
//         className: "",
//         html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #ffffff;box-shadow:0 1px 5px rgba(0,0,0,.45)"></div>`,
//         iconSize: [18, 18],
//         iconAnchor: [9, 9],
//     });
// }

// function timeAgo(ts: number) {
//     const s = Math.floor((Date.now() - ts) / 1000);
//     if (s < 60) return `${s}s ago`;
//     const m = Math.floor(s / 60);
//     if (m < 60) return `${m} min ago`;
//     const h = Math.floor(m / 60);
//     return `${h} h ago`;
// }

// function FitToBuses({ points }: { points: [number, number][] }) {
//     const map = useMap();
//     const didFit = useRef(false);
//     useEffect(() => {
//         if (didFit.current || points.length === 0) return;
//         if (points.length === 1) {
//             map.setView(points[0], 15);
//         } else {
//             map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
//         }
//         didFit.current = true;
//     }, [points, map]);
//     return null;
// }

// function FlyToBus({ target }: { target: [number, number] | null }) {
//     const map = useMap();
//     useEffect(() => {
//         if (target) map.flyTo(target, Math.max(map.getZoom(), 16), { duration: 0.6 });
//     }, [target, map]);
//     return null;
// }

// /* ============================================================
//    Component
//    ============================================================ */
// export default function AllBusLive() {
//     const {schoolId} = useAuthData()
//     const { socket, isConnected } = useSocket();
//     const { data: assignments = [], isLoading } = useGetTodaysAssignments();

//     const [liveByBus, setLiveByBus] = useState<Record<string, BusLiveState>>({});
//     const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
//     const markerRefs = useRef<Record<string, L.Marker | null>>({});

//     // join the school-wide room so fleet pings for every bus reach this page.
//     // Safe to call even if your socket middleware already auto-joins on connect.
//     useEffect(() => {
//         if (!socket || !isConnected || !schoolId) return;
//         socket.emit("join", schoolId);
//         return () => {
//             socket.emit("leave", schoolId);
//         };
//     }, [socket, isConnected, schoolId]);

//     useEffect(() => {
//         if (!socket) return;

//         const handleLocationUpdate = (payload: LocationUpdatePayload) => {
//             setLiveByBus((prev) => ({
//                 ...prev,
//                 [payload.busId]: {
//                     lat: payload.lat,
//                     lng: payload.lng,
//                     speed: payload.speed,
//                     trackedKm: payload.trackedKm,
//                     tripId: payload.tripId,
//                     lastUpdatedAt: Date.now(),
//                 },
//             }));
//         };

//         socket.on("location:update", handleLocationUpdate);
//         return () => {
//             socket.off("location:update", handleLocationUpdate);
//         };
//     }, [socket]);

//     // tick every 15s just to re-derive "stale" status / refresh "x min ago" labels
//     const [, forceTick] = useState(0);
//     useEffect(() => {
//         const t = setInterval(() => forceTick((n) => n + 1), 15000);
//         return () => clearInterval(t);
//     }, []);

//     const regOf = (row: ITodaysAssignmentRow) => row.registrationNo || row.busNumber || "—";

//     const rows: FleetRow[] = useMemo(() => {
//         return assignments
//             .map((a) => ({ ...a, live: liveByBus[a.busId] }))
//             .sort((a, b) => {
//                 const aLive = a.live && Date.now() - a.live.lastUpdatedAt < STALE_AFTER_MS;
//                 const bLive = b.live && Date.now() - b.live.lastUpdatedAt < STALE_AFTER_MS;
//                 if (aLive !== bLive) return aLive ? -1 : 1;
//                 return regOf(a).localeCompare(regOf(b));
//             });
//     }, [assignments, liveByBus]);


//     const points: [number, number][] = useMemo(
//         () => Object.values(liveByBus).map((l) => [l.lat, l.lng]),
//         [liveByBus]
//     );

//     const selectedTarget: [number, number] | null = useMemo(() => {
//         if (!selectedBusId) return null;
//         const l = liveByBus[selectedBusId];
//         return l ? [l.lat, l.lng] : null;
//     }, [selectedBusId, liveByBus]);

//     const selectBus = (busId: string) => {
//         setSelectedBusId(busId);
//         const m = markerRefs.current[busId];
//         if (m) m.openPopup();
//     };

//     const statusOf = (row: FleetRow): { label: string; color: string } => {
//         if (!row.live) return { label: "Not started", color: "#64748B" };
//         const stale = Date.now() - row.live.lastUpdatedAt > STALE_AFTER_MS;
//         if (stale) return { label: `Offline · ${timeAgo(row.live.lastUpdatedAt)}`, color: "#E11D48" };
//         return { label: `On trip · ${Math.round(row.live.speed)} km/h`, color: "#059669" };
//     };

//     return (
//         <div className="p-4 sm:p-6 space-y-6 bg-mainBg min-h-screen">
//             <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-1.5 mb-2  border-b-2 border-border">
//                 <div>
//                     <h1 className="text-2xl font-semibold text-foreground flex items-center gap-3">
//                         <i className="fas fa-satellite-dish text-primary"></i>
//                         Live Fleet
//                     </h1>
//                     <p className="text-sm text-muted mt-1">
//                         Where every bus is right now, and who is driving it.
//                     </p>
//                 </div>
//                 <div className="flex items-center gap-2 text-sm">
//                     <span
//                         className="w-2.5 h-2.5 rounded-full"
//                         style={{ background: isConnected ? "#059669" : "#E11D48" }}
//                     />
//                     <span className="text-muted">{isConnected ? "Live" : "Reconnecting…"}</span>
//                 </div>
//             </header>

//             <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4">
//                 {/* Map */}
//                 <div className="order-1 bg-surface border border-border rounded-xl overflow-hidden shadow-sm h-[380px] lg:h-[620px]">
//                     <MapContainer center={FALLBACK_CENTER} zoom={13} style={{ width: "100%", height: "100%" }}>
//                         <TileLayer
//                             attribution='&copy; OpenStreetMap contributors'
//                             url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//                         />
//                         <FitToBuses points={points} />
//                         <FlyToBus target={selectedTarget} />

//                         {rows.map((row) => {
//                             if (!row.live) return null;
//                             const { color } = statusOf(row);
//                             return (
//                                 <Marker
//                                     key={row.busId}
//                                     position={[row.live.lat, row.live.lng]}
//                                     icon={busIcon(color)}
//                                     ref={(ref) => {
//                                         markerRefs.current[row.busId] = ref;
//                                     }}
//                                     eventHandlers={{ click: () => setSelectedBusId(row.busId) }}
//                                 >
//                                     <Popup>
//                                         <div className="text-sm">
//                                             <b>{regOf(row)}</b>
//                                             <div className="text-xs text-muted">
//                                                 {row.driverName || "No driver"} · {Math.round(row.live.speed)} km/h
//                                             </div>
//                                             <div className="text-xs text-muted">{row.live.trackedKm.toFixed(1)} km this trip</div>
//                                         </div>
//                                     </Popup>
//                                 </Marker>
//                             );
//                         })}
//                     </MapContainer>
//                 </div>

//                 {/* List */}
//                 <div className="order-2 space-y-2 max-h-[620px] overflow-y-auto pr-1">
//                     {isLoading && <div className="text-sm text-muted text-center py-10">Loading fleet…</div>}

//                     {!isLoading && rows.length === 0 && (
//                         <div className="bg-surface border border-border rounded-xl p-6 text-center text-sm text-muted">
//                             No buses assigned today.
//                         </div>
//                     )}

//                     {rows.map((row) => {
//                         const status = statusOf(row);
//                         const isSelected = selectedBusId === row.busId;
//                         return (
//                             <button
//                                 key={row.busId}
//                                 onClick={() => row.live && selectBus(row.busId)}
//                                 disabled={!row.live}
//                                 className={`w-full text-left bg-surface border rounded-xl p-3 flex items-center gap-3 transition-colors ${isSelected ? "border-primary" : "border-border"
//                                     } ${row.live ? "hover:bg-background cursor-pointer" : "opacity-70 cursor-default"}`}
//                             >
//                                 <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: status.color }} />
//                                 <div className="flex-1 min-w-0">
//                                     <div className="flex items-center gap-2 flex-wrap">
//                                         <b className="text-foreground">{regOf(row)}</b>
//                                         {row.assignmentType !== "default" && (
//                                             <span className="text-[10px] font-bold uppercase tracking-wide text-muted bg-background border border-border rounded-full px-2 py-0.5">
//                                                 {row.assignmentType.replace("_", " ")}
//                                             </span>
//                                         )}
//                                     </div>
//                                     <div className="text-xs text-muted truncate">
//                                         {row.driverName || "No driver assigned"}
//                                     </div>
//                                     <div className="text-xs mt-0.5" style={{ color: status.color }}>
//                                         {status.label}
//                                     </div>
//                                 </div>
//                                 {row.live && (
//                                     <div className="text-right shrink-0">
//                                         <div className="text-sm font-bold text-foreground">{row.live.trackedKm.toFixed(1)} km</div>
//                                         <div className="text-[10px] text-muted">this trip</div>
//                                     </div>
//                                 )}
//                             </button>
//                         );
//                     })}
//                 </div>
//             </div>
//         </div>
//     );
// }



import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useSocket } from "../../../lib/SocketContext";
import { useGetTodaysAssignments } from "../../../api_services/transport_api/busAssignmentApi"; // 🔧 adjust to the actual hook's real path/name
import { useAuthData } from "../../../hooks/useAuthData";

/* ============================================================
   Types
   ============================================================ */
interface LocationUpdatePayload {
    busId: string;
    tripId: string;
    lat: number;
    lng: number;
    speed: number;
    trackedKm: number;
    timestamp: string;
}

interface BusLiveState {
    lat: number;
    lng: number;
    speed: number;
    trackedKm: number;
    tripId: string;
    lastUpdatedAt: number; // Date.now() of last ping received
}
interface ITodaysAssignmentRow {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    userId: string | null;
    driverName: string | null;
    driverPhone: string | null;
    assignmentType: "default" | "self_switch" | "substitute" | "unassigned";
    assignmentId: string | null;
    validTo: string | null;
}

type FleetRow = ITodaysAssignmentRow & { live?: BusLiveState };

/* ============================================================
   Config
   ============================================================ */
const STALE_AFTER_MS = 90 * 1000; // no ping in 90s → treat as offline, not "on trip"
const FALLBACK_CENTER: [number, number] = [13.0827, 80.2707];

// Status palette pulled straight from the ash/gray theme tokens — the only
// spots of color allowed on the page, so a glance at the dot tells the story.
const STATUS_COLOR = {
    onTrip: "var(--status-success)",
    offline: "var(--status-danger)",
    notStarted: "var(--text-muted)",
} as const;

function busIcon(color: string) {
    return L.divIcon({
        className: "",
        html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid var(--bg-surface, #fff);box-shadow:0 1px 6px rgba(26,26,26,.35)"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
    });
}

function timeAgo(ts: number) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m} min ago`;
    const h = Math.floor(m / 60);
    return `${h} h ago`;
}

function FitToBuses({ points }: { points: [number, number][] }) {
    const map = useMap();
    const didFit = useRef(false);
    useEffect(() => {
        if (didFit.current || points.length === 0) return;
        if (points.length === 1) {
            map.setView(points[0], 15);
        } else {
            map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
        }
        didFit.current = true;
    }, [points, map]);
    return null;
}

function FlyToBus({ target }: { target: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (target) map.flyTo(target, Math.max(map.getZoom(), 16), { duration: 0.6 });
    }, [target, map]);
    return null;
}

/* ============================================================
   Component
   ============================================================ */
export default function AllBusLive() {
    const { schoolId } = useAuthData();
    const { socket, isConnected } = useSocket();
    const { data: assignments = [], isLoading } = useGetTodaysAssignments();

    const [liveByBus, setLiveByBus] = useState<Record<string, BusLiveState>>({});
    const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
    const markerRefs = useRef<Record<string, L.Marker | null>>({});

    // join the school-wide room so fleet pings for every bus reach this page.
    // Safe to call even if your socket middleware already auto-joins on connect.
    useEffect(() => {
        if (!socket || !isConnected || !schoolId) return;
        socket.emit("join", schoolId);
        return () => {
            socket.emit("leave", schoolId);
        };
    }, [socket, isConnected, schoolId]);

    useEffect(() => {
        if (!socket) return;

        const handleLocationUpdate = (payload: LocationUpdatePayload) => {
            setLiveByBus((prev) => ({
                ...prev,
                [payload.busId]: {
                    lat: payload.lat,
                    lng: payload.lng,
                    speed: payload.speed,
                    trackedKm: payload.trackedKm,
                    tripId: payload.tripId,
                    lastUpdatedAt: Date.now(),
                },
            }));
        };

        socket.on("location:update", handleLocationUpdate);
        return () => {
            socket.off("location:update", handleLocationUpdate);
        };
    }, [socket]);

    // tick every 15s just to re-derive "stale" status / refresh "x min ago" labels
    const [, forceTick] = useState(0);
    useEffect(() => {
        const t = setInterval(() => forceTick((n) => n + 1), 15000);
        return () => clearInterval(t);
    }, []);

    const regOf = (row: ITodaysAssignmentRow) => row.registrationNo || row.busNumber || "—";
    const initialOf = (row: ITodaysAssignmentRow) => regOf(row).replace(/[^A-Za-z0-9]/g, "").slice(-2) || "–";

    const rows: FleetRow[] = useMemo(() => {
        return assignments
            .map((a) => ({ ...a, live: liveByBus[a.busId] }))
            .sort((a, b) => {
                const aLive = a.live && Date.now() - a.live.lastUpdatedAt < STALE_AFTER_MS;
                const bLive = b.live && Date.now() - b.live.lastUpdatedAt < STALE_AFTER_MS;
                if (aLive !== bLive) return aLive ? -1 : 1;
                return regOf(a).localeCompare(regOf(b));
            });
    }, [assignments, liveByBus]);

    const points: [number, number][] = useMemo(
        () => Object.values(liveByBus).map((l) => [l.lat, l.lng]),
        [liveByBus]
    );

    const selectedTarget: [number, number] | null = useMemo(() => {
        if (!selectedBusId) return null;
        const l = liveByBus[selectedBusId];
        return l ? [l.lat, l.lng] : null;
    }, [selectedBusId, liveByBus]);

    const selectBus = (busId: string) => {
        setSelectedBusId(busId);
        const m = markerRefs.current[busId];
        if (m) m.openPopup();
    };

    const statusOf = (row: FleetRow): { label: string; color: string; key: "onTrip" | "offline" | "notStarted" } => {
        if (!row.live) return { label: "Not started", color: STATUS_COLOR.notStarted, key: "notStarted" };
        const stale = Date.now() - row.live.lastUpdatedAt > STALE_AFTER_MS;
        if (stale) return { label: `Offline · ${timeAgo(row.live.lastUpdatedAt)}`, color: STATUS_COLOR.offline, key: "offline" };
        return { label: `On trip · ${Math.round(row.live.speed)} km/h`, color: STATUS_COLOR.onTrip, key: "onTrip" };
    };

    const counts = useMemo(() => {
        let onTrip = 0, offline = 0, notStarted = 0;
        for (const row of rows) {
            const k = statusOf(row).key;
            if (k === "onTrip") onTrip++;
            else if (k === "offline") offline++;
            else notStarted++;
        }
        return { onTrip, offline, notStarted, total: rows.length };
    }, [rows]);

    return (
        <div className="h-full w-full bg-background flex flex-col">
            {/* Top band — plain surface, matches the rest of the page; the primary color carries the identity instead */}
            {/* Header — matches the house style used elsewhere (text-2xl font-bold + inline icon) */}
            <header className="w-full px-6 lg:px-10 py-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border shrink-0 bg-surface">
                <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-bus text-primary"></i>
                        Live fleet
                    </h1>
                    <p className="text-sm text-muted mt-1">
                        Where every bus is right now, and who is driving it.
                    </p>
                </div>

                <div className="flex items-center gap-2 w-fit">
                    <span className="relative flex h-2 w-2">
                        {isConnected && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
                                style={{ background: STATUS_COLOR.onTrip }} />
                        )}
                        <span className="relative inline-flex rounded-full h-2 w-2"
                            style={{ background: isConnected ? STATUS_COLOR.onTrip : STATUS_COLOR.offline }} />
                    </span>
                    <span className="text-sm font-medium text-foreground">
                        {isConnected ? "Live" : "Reconnecting…"}
                    </span>
                </div>
            </header>

            <div className="w-full flex-1 min-h-0 px-6 lg:px-10 py-5 flex flex-col gap-4">
                {/* Status strip — a real breakdown of the fleet right now, not decoration */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                    <StatTile icon="fa-bus" label="Buses today" value={counts.total} color="var(--brand-primary)" />
                    <StatTile icon="fa-route" label="On trip" value={counts.onTrip} color={STATUS_COLOR.onTrip} />
                    <StatTile icon="fa-plug-circle-xmark" label="Offline" value={counts.offline} color={STATUS_COLOR.offline} />
                    <StatTile icon="fa-hourglass-half" label="Not started" value={counts.notStarted} color={STATUS_COLOR.notStarted} />
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.9fr)_minmax(320px,1fr)] gap-5 flex-1 min-h-0">
                    {/* Map — the stage: largest surface, generous radius, sits above the roster visually */}
                    <div className="order-1 bg-surface border border-border rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(26,26,26,0.06)] h-[420px] xl:h-auto">
                        <MapContainer center={FALLBACK_CENTER} zoom={13} style={{ width: "100%", height: "100%" }}>
                            <TileLayer
                                attribution='&copy; OpenStreetMap contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <FitToBuses points={points} />
                            <FlyToBus target={selectedTarget} />

                            {rows.map((row) => {
                                if (!row.live) return null;
                                const { color } = statusOf(row);
                                return (
                                    <Marker
                                        key={row.busId}
                                        position={[row.live.lat, row.live.lng]}
                                        icon={busIcon(color)}
                                        ref={(ref) => {
                                            markerRefs.current[row.busId] = ref;
                                        }}
                                        eventHandlers={{ click: () => setSelectedBusId(row.busId) }}
                                    >
                                        <Popup>
                                            <div className="text-sm">
                                                <b>{regOf(row)}</b>
                                                <div className="text-xs text-muted">
                                                    {row.driverName || "No driver"} · {Math.round(row.live.speed)} km/h
                                                </div>
                                                <div className="text-xs text-muted">{row.live.trackedKm.toFixed(1)} km this trip</div>
                                            </div>
                                        </Popup>
                                    </Marker>
                                );
                            })}
                        </MapContainer>
                    </div>

                    {/* Roster — white surface like the rest of the page; only the active row gets a tinted background */}
                    <div className="order-2 bg-surface border border-border rounded-2xl flex flex-col h-[420px] xl:h-auto overflow-hidden">
                        <div className="px-4 py-3 border-b border-border-soft flex items-center justify-between shrink-0">
                            <span className="text-sm font-semibold text-foreground">Roster</span>
                            <span className="text-xs text-muted tabular-nums">{rows.length} buses</span>
                        </div>

                        <div className="flex-1 overflow-y-auto p-2 space-y-2">
                            {isLoading && (
                                <div className="text-sm text-muted text-center py-10">Loading fleet…</div>
                            )}

                            {!isLoading && rows.length === 0 && (
                                <div className="p-6 text-center text-sm text-muted">
                                    No buses assigned today.
                                </div>
                            )}

                            {rows.map((row) => {
                                const status = statusOf(row);
                                const isSelected = selectedBusId === row.busId;
                                return (
                                    <button
                                        key={row.busId}
                                        onClick={() => row.live && selectBus(row.busId)}
                                        disabled={!row.live}
                                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 transition-colors border ${isSelected
                                                ? "border-primary bg-primary-soft/50"
                                                : "border-transparent"
                                            } ${row.live ? "hover:bg-background cursor-pointer" : "opacity-60 cursor-default"}`}
                                    >
                                        <span
                                            className="shrink-0 w-8 h-8 rounded-full grid place-items-center text-[11px] font-semibold text-inverse"
                                            style={{ background: status.color }}
                                        >
                                            {initialOf(row)}
                                        </span>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <b className="text-foreground text-sm">{regOf(row)}</b>
                                                {row.assignmentType !== "default" && (
                                                    <span className="text-[10px] font-medium text-muted bg-background border border-border-soft rounded-full px-2 py-0.5">
                                                        {row.assignmentType.replace("_", " ")}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-xs text-muted truncate">
                                                {row.driverName || "No driver assigned"}
                                            </div>
                                            <div className="text-xs mt-0.5 font-medium" style={{ color: status.color }}>
                                                {status.label}
                                            </div>
                                        </div>

                                        {row.live && (
                                            <div className="text-right shrink-0">
                                                <div className="text-sm font-semibold text-foreground tabular-nums">
                                                    {row.live.trackedKm.toFixed(1)} km
                                                </div>
                                                <div className="text-[10px] text-muted">this trip</div>
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatTile({ icon, label, value, color }: { icon: string; label: string; value: number; color: string }) {
    return (
        <div className="bg-surface border border-border rounded-xl px-4 py-3 flex items-center gap-3">
            <span
                className="w-9 h-9 rounded-lg grid place-items-center shrink-0"
                style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
            >
                <i className={`fas ${icon} text-sm`} />
            </span>
            <div className="min-w-0">
                <div className="text-xl font-semibold text-foreground tabular-nums leading-none">{value}</div>
                <div className="text-xs font-medium text-muted mt-1 truncate">{label}</div>
            </div>
        </div>
    );
}   