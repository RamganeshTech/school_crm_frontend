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

function busIcon(color: string) {
    return L.divIcon({
        className: "",
        html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #ffffff;box-shadow:0 1px 5px rgba(0,0,0,.45)"></div>`,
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
    const {schoolId} = useAuthData()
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

    const statusOf = (row: FleetRow): { label: string; color: string } => {
        if (!row.live) return { label: "Not started", color: "#64748B" };
        const stale = Date.now() - row.live.lastUpdatedAt > STALE_AFTER_MS;
        if (stale) return { label: `Offline · ${timeAgo(row.live.lastUpdatedAt)}`, color: "#E11D48" };
        return { label: `On trip · ${Math.round(row.live.speed)} km/h`, color: "#059669" };
    };

    return (
        <div className="p-4 sm:p-6 space-y-6 bg-mainBg min-h-screen">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-1.5 mb-2  border-b-2 border-border">
                <div>
                    <h1 className="text-2xl font-semibold text-foreground flex items-center gap-3">
                        <i className="fas fa-satellite-dish text-primary"></i>
                        Live Fleet
                    </h1>
                    <p className="text-sm text-muted mt-1">
                        Where every bus is right now, and who is driving it.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                    <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ background: isConnected ? "#059669" : "#E11D48" }}
                    />
                    <span className="text-muted">{isConnected ? "Live" : "Reconnecting…"}</span>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4">
                {/* Map */}
                <div className="order-1 bg-surface border border-border rounded-xl overflow-hidden shadow-sm h-[380px] lg:h-[620px]">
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

                {/* List */}
                <div className="order-2 space-y-2 max-h-[620px] overflow-y-auto pr-1">
                    {isLoading && <div className="text-sm text-muted text-center py-10">Loading fleet…</div>}

                    {!isLoading && rows.length === 0 && (
                        <div className="bg-surface border border-border rounded-xl p-6 text-center text-sm text-muted">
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
                                className={`w-full text-left bg-surface border rounded-xl p-3 flex items-center gap-3 transition-colors ${isSelected ? "border-primary" : "border-border"
                                    } ${row.live ? "hover:bg-background cursor-pointer" : "opacity-70 cursor-default"}`}
                            >
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: status.color }} />
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <b className="text-foreground">{regOf(row)}</b>
                                        {row.assignmentType !== "default" && (
                                            <span className="text-[10px] font-bold uppercase tracking-wide text-muted bg-background border border-border rounded-full px-2 py-0.5">
                                                {row.assignmentType.replace("_", " ")}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-muted truncate">
                                        {row.driverName || "No driver assigned"}
                                    </div>
                                    <div className="text-xs mt-0.5" style={{ color: status.color }}>
                                        {status.label}
                                    </div>
                                </div>
                                {row.live && (
                                    <div className="text-right shrink-0">
                                        <div className="text-sm font-bold text-foreground">{row.live.trackedKm.toFixed(1)} km</div>
                                        <div className="text-[10px] text-muted">this trip</div>
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}