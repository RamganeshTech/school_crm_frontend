// pages/transport/geofence/GeofenceCandidates.tsx
import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import {
    useAddGeofenceFromCandidate,
    useGetAllGeofenceCandidates,
    useGetGeofenceCandidateById,
    type GeofenceCandidateStatus,
    type IGeofenceCandidate,
} from "../../../api_services/transport_api/geoFenceCandidateApi";
import type { GeofenceType } from "../../../api_services/transport_api/geoFenceApi";
import { GEOFENCE_TYPES } from "../geoFence_pages/GeoFence";
import { SearchSelect } from "../../../shared/ui/SearchSelect";
import { startIcon } from "../busTracker_pages/TripRouteHistoryPlayerMap";
import TripRouteHistoryPlayerMap from "../busTracker_pages/TripRouteHistoryPlayerMap";
import { Button } from "../../../shared/ui/Button";
import { useAuthData } from "../../../hooks/useAuthData";
import { toast } from "../../../shared/ui/ToastContext";
import { SideModal } from "../../../shared/ui/SideModal"; // adjust path to your actual location
import { Input, Label } from "../../../shared/ui/Input";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Badge } from "../../../shared/ui/Badge";

const STATUS_OPTIONS: { value: GeofenceCandidateStatus | "all"; label: string }[] = [
    { value: "all", label: "All statuses" },
    { value: "awaiting_recurrence", label: "Awaiting recurrence" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
];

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

function candidateLabel(c: IGeofenceCandidate): string {
    const prefix = c.kind === "corridor" ? "Route" : "Place";
    return c.geoFenceCandidateNo ? `${prefix} ${c.geoFenceCandidateNo}` : prefix;
}

function haversineKm(a: [number, number], b: [number, number]): number {
    const R = 6371, toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(b[0] - a[0]), dLng = toRad(b[1] - a[1]);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
}
function largestCluster(points: [number, number][], radiusKm = 50): [number, number][] {
    if (points.length < 2) return points;
    let best: [number, number][] = [points[0]];
    for (const p of points) {
        const near = points.filter((q) => haversineKm(p, q) <= radiusKm);
        if (near.length > best.length) best = near;
    }
    return best;
}

/** Static view for a POINT candidate — no travelled path to play, just where it is + what we know. */
function CandidatePointMap({ candidate }: { candidate: IGeofenceCandidate }) {
    const p = pointLatLng(candidate);
    if (!p) return <div className="text-sm text-muted p-4">No coordinates stored for this stop.</div>;
    return (
        <div className="w-full h-[280px] rounded-xl overflow-hidden border border-border">
            <MapContainer center={p} zoom={16} style={{ height: "100%", width: "100%" }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Circle center={p} radius={candidate.radiusM || 75} pathOptions={{ color: "#4F46E5", fillOpacity: 0.2, weight: 2 }} />
                <Marker position={p} icon={startIcon} />
            </MapContainer>
        </div>
    );
}

export default function GeofenceCandidatesPage() {
    const { schoolId } = useAuthData();

    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const [statusFilter, setStatusFilter] = useState<GeofenceCandidateStatus | "all">("all");

    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [approveKind, setApproveKind] = useState<"point" | "corridor">("point");
    const [approveType, setApproveType] = useState<GeofenceType | "">("");
    const [approveName, setApproveName] = useState("");
    const [approveRadiusM, setApproveRadiusM] = useState<number>(75);
    const [approveCorridorWidthM, setApproveCorridorWidthM] = useState<number>(50);

    const { data: candidates = [], isLoading: listLoading, isError: listError } = useGetAllGeofenceCandidates(
        schoolId!,
        statusFilter === "all" ? undefined : { status: statusFilter }
    );

    const { data: selectedDetail, isLoading: detailLoading } = useGetGeofenceCandidateById(selectedId || "");


    const kindOptions = [
        { value: "point", label: "Place" },
        { value: "corridor", label: "Route corridor" },
    ];
    const modalTypeOptions = GEOFENCE_TYPES.map((t) => ({ value: t, label: t }));

    const handleKindChange = (newKind: "point" | "corridor") => {
        setApproveKind(newKind);
        setApproveType("");
    };


    const addGeofence = useAddGeofenceFromCandidate();

    const selected = selectedDetail || candidates.find((c) => c._id === selectedId) || null;
    const isCorridor = selected?.kind === "corridor";

    const latestTripId = useMemo(() => {
        if (!selected?.tripIds?.length) return "";
        const last = selected.tripIds[selected.tripIds.length - 1] as any;
        return typeof last === "string" ? last : last?._id || "";
    }, [selected]);

    // main map ALWAYS shows every candidate — selection no longer drives it
    const allBoundsPositions: [number, number][] = useMemo(() => {
        const pts: [number, number][] = [];
        candidates.forEach((c) => {
            if (c.kind === "point") { const p = pointLatLng(c); if (p) pts.push(p); }
            else pts.push(...corridorPath(c));
        });
        return pts;
    }, [candidates]);

    const clusterPositions = useMemo(() => largestCluster(allBoundsPositions), [allBoundsPositions]);

    const defaultCenter: [number, number] | null = useMemo(() => {
        if (!clusterPositions.length) return null;
        const lat = clusterPositions.reduce((s, p) => s + p[0], 0) / clusterPositions.length;
        const lng = clusterPositions.reduce((s, p) => s + p[1], 0) / clusterPositions.length;
        return [lat, lng];
    }, [clusterPositions]);

    // const typeOptions = isCorridor ? [{ value: "Route corridor", label: "Route corridor" }] : GEOFENCE_TYPES.map((t) => ({ value: t, label: t }));

    const openCandidate = (id: string) => {
        setSelectedId(id);
        setDetailOpen(true);
    };

    // Deep link from a Classification card's "Review unlisted stop / route" button.
    // Opens the matching candidate on load, regardless of the current status filter
    // or whether the main list has finished loading — selectedDetail fetches on its own.
    useEffect(() => {
        const idFromUrl = searchParams.get("id");
        if (idFromUrl) openCandidate(idFromUrl);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const openAddModal = () => {
        if (!selected) return;
        const defaultKind = selected.kind; // defaults to detected kind, user may override
        setApproveKind(defaultKind);
        setApproveType("");
        setApproveName("");
        setApproveRadiusM(selected.radiusM || 75);
        setApproveCorridorWidthM(selected.corridorWidthM || 50);
        setShowAddModal(true);
    };

    const handleApprove = async () => {
        try {
            if (!selected || !approveType || !approveName.trim()) return;
            await addGeofence.mutateAsync({
                id: selected._id,
                kind: approveKind,
                type: approveType as GeofenceType,
                name: approveName.trim(),
                ...(approveKind === "corridor" ? { corridorWidthM: approveCorridorWidthM } : { radiusM: approveRadiusM }),
            });
            toast.success("Geofence approved!");
            setShowAddModal(false);
            setDetailOpen(false);
            setSelectedId(null);
        } catch (error: any) {
            toast.error(error.message || "Failed to approve geofence");
        }
    };

    const pointCount = candidates.filter((c) => c.kind === "point").length;
    const corridorCount = candidates.filter((c) => c.kind === "corridor").length;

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

            <div className="grid grid-cols-10 h-full gap-4">
                {/* LEFT: always-all map, no selection dependency */}
                {/* <div className="col-span-10 h-full max-h-[75%] lg:col-span-7 bg-surface border border-border rounded-xl shadow-sm"> */}
                <div className="col-span-10 h-[320px] sm:h-[420px] lg:h-full lg:max-h-[75%] lg:col-span-7 bg-surface border border-border rounded-xl shadow-sm">
                    <div className="h-full rounded-xl overflow-hidden">
                        {listLoading ? (
                            <div className="h-full flex items-center justify-center text-muted text-sm">Loading…</div>
                        ) : !candidates.length || !defaultCenter ? (
                            <div className="h-full flex items-center justify-center text-muted text-sm">Nothing spotted yet. 🎉</div>
                        ) : (
                            <MapContainer key={schoolId} center={defaultCenter} zoom={13} style={{ height: "100%", width: "100%" }}>
                                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                <FitBounds positions={clusterPositions} />
                                {candidates.map((c, i) => {
                                    const color = colorFor(i);
                                    if (c.kind === "corridor") {
                                        const p = corridorPath(c);
                                        if (p.length < 2) return null;
                                        return (
                                            <Polyline
                                                key={c._id}
                                                positions={p}
                                                pathOptions={{ color, weight: 3, opacity: 0.8 }}
                                                eventHandlers={{ click: () => openCandidate(c._id) }}
                                            />
                                        );
                                    }
                                    const p = pointLatLng(c);
                                    if (!p) return null;
                                    return (
                                        <Circle
                                            key={c._id}
                                            center={p}
                                            radius={c.radiusM || 75}
                                            pathOptions={{ color, fillOpacity: 0.15, opacity: 0.8, weight: 2 }}
                                            eventHandlers={{ click: () => openCandidate(c._id) }}
                                        />
                                    );
                                })}
                            </MapContainer>
                        )}
                    </div>
                </div>

                {/* RIGHT: list — click opens the SideModal with that candidate alone */}
                <div className="col-span-10 h-[85%] lg:col-span-3 bg-surface border border-border rounded-xl p-3 flex flex-col">
                    <div className="pb-2 mb-2 border-b border-border">
                        <div className="text-sm font-bold text-foreground">{candidates.length} spotted</div>
                        <div className="text-xs text-muted">{pointCount} stops · {corridorCount} routes</div>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2">
                        {listError && <div className="text-sm text-danger">Could not load the list.</div>}
                        {!listLoading && !candidates.length && <div className="text-sm text-muted">Nothing here. 🎉</div>}

                        {candidates.map((c: IGeofenceCandidate) => {
                            const sel = selectedId === c._id && detailOpen;
                            return (
                                <button
                                    key={c._id}
                                    onClick={() => openCandidate(c._id)}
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



            {/* SIDE MODAL: the one selected candidate, alone */}
            <SideModal
                isOpen={detailOpen}
                // onClose={() => { setDetailOpen(false); setSelectedId(null); }}
                onClose={() => {
                    setDetailOpen(false);
                    setSelectedId(null);
                    if (searchParams.get("id")) {
                        searchParams.delete("id");
                        setSearchParams(searchParams, { replace: true });
                    }
                }}
                title={selected ? candidateLabel(selected) : "Candidate"}
                width="w-full sm:w-[520px] md:w-[620px]"
                actions={
                    selected && selected.status !== "approved" ? (
                        <Button variant="primary" leftIcon="fas fa-plus" onClick={openAddModal}>
                            Add as Geofence
                        </Button>
                    ) : null
                }
            >
                {detailLoading && (
                    <div className="flex items-center justify-center py-10 text-muted text-sm gap-2">
                        <i className="fas fa-circle-notch fa-spin"></i> Loading…
                    </div>
                )}

                {!detailLoading && selected && (
                    <div className="space-y-6">

                        {/* ===== Candidate Information — single outer border, 3-per-row grid, no heading ===== */}
                        <div className="rounded-xl">
                            <div className="flex items-center gap-2 text-base font-semibold text-foreground pb-3 mb-4 border-b border-border">
                                <i className={`fas ${selected.kind === "corridor" ? "fa-route" : "fa-location-dot"} text-primary`}></i>
                                {selected.kind === "corridor" ? "Route" : "Place"} Information
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <Label>Geofence Candidate No</Label>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                            <i className="fas fa-hashtag text-primary text-xs"></i>
                                        </div>
                                        <p className="font-medium text-foreground leading-tight text-sm">
                                            {selected.geoFenceCandidateNo || "Not generated"}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <Label>Kind</Label>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                            <i className={`fas ${selected.kind === "corridor" ? "fa-route" : "fa-location-dot"} text-primary text-xs`}></i>
                                        </div>
                                        <p className="font-medium text-foreground leading-tight text-sm">
                                            {selected.kind === "corridor" ? "Route" : "Place"}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <Label>Status</Label>
                                    <Badge
                                        variant={selected.status === "approved" ? "success" : selected.status === "rejected" ? "danger" : "warning"}
                                        icon={selected.status === "approved" ? "fas fa-circle-check" : selected.status === "rejected" ? "fas fa-circle-xmark" : "fas fa-clock"}
                                    >
                                        {STATUS_LABEL[selected.status]}
                                    </Badge>
                                </div>

                                <div>
                                    <Label>Times Detected</Label>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                            <i className="fas fa-rotate text-primary text-xs"></i>
                                        </div>
                                        <p className="font-medium text-foreground leading-tight text-sm">
                                            {selected.occurrenceCount} time{selected.occurrenceCount === 1 ? "" : "s"}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <Label>Linked Logs</Label>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                            <i className="fas fa-file-lines text-primary text-xs"></i>
                                        </div>
                                        <p className="font-medium text-foreground leading-tight text-sm">
                                            {selectedDetail?.tripIds?.length ?? 0}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ===== Linked Daily Logs ===== */}
                        <div>
                            <Label>Trip Log References</Label>
                            {!selectedDetail ? (
                                <div className="text-sm text-muted flex items-center gap-2">
                                    <i className="fas fa-circle-notch fa-spin text-xs"></i> Loading…
                                </div>
                            ) : !selectedDetail.tripIds?.length ? (
                                <div className="text-sm text-muted">No trips linked yet.</div>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {selectedDetail.tripIds.map((t) => (
                                        <button key={t._id} type="button" onClick={() => navigate(`../dailytriplog?trip=${t._id}`)} className="cursor-pointer">
                                            <Badge variant="primary" icon="fas fa-arrow-up-right-from-square" className="hover:bg-primary hover:text-white transition-colors">
                                                {t.dailyLogNo}
                                            </Badge>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* ===== Map — last element in the modal ===== */}
                        <div>
                            <Label>{isCorridor ? "Route Travelled Player" : "Location"}</Label>
                            {isCorridor ? (
                                latestTripId ? (
                                    <div className="w-full rounded-xl border border-border overflow-hidden shadow-sm">
                                        <TripRouteHistoryPlayerMap tripId={latestTripId} schoolId={schoolId!} />
                                    </div>
                                ) : (
                                    <div className="text-sm text-muted flex items-center gap-2">
                                        <i className="fas fa-circle-info text-xs"></i>
                                        No trip linked to this route yet to play back.
                                    </div>
                                )
                            ) : (
                                <CandidatePointMap candidate={selected} />
                            )}
                        </div>
                    </div>
                )}
            </SideModal>

            {/* ADD AS GEOFENCE — sits above the SideModal */}
            {showAddModal && selected && (
                <div className="fixed inset-0 bg-black/40 z-[10000] flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
                    <div className="bg-surface rounded-xl shadow-xl w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-foreground">Add as Geofence</h3>
                        <p className="text-sm text-muted mt-1 mb-4">
                            Confirm the type for "{candidateLabel(selected)}".
                        </p>
                        <div className="space-y-3">
                            <div>
                                <label className="text-xs font-semibold text-muted">Kind</label>
                                <SearchSelect
                                    options={kindOptions}
                                    value={approveKind}
                                    onChange={(d) => handleKindChange(d.value as "point" | "corridor")}
                                    placeholder="Select kind"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-muted">Type</label>
                                <SearchSelect
                                    options={modalTypeOptions}
                                    value={approveType}
                                    onChange={(d) => setApproveType(d.value as GeofenceType)}
                                    placeholder="Select geofence type"
                                />
                            </div>

                            <Input
                                id="approveName"
                                label="Name"
                                placeholder={`e.g. ${candidateLabel(selected)}`}
                                value={approveName}
                                onChange={(e) => setApproveName(e.target.value)}
                                wrapperClassName="w-full"
                            />

                            {approveKind === "corridor" ? (
                                <div>
                                    <Input
                                        id="approveCorridorWidthM"
                                        label="Corridor width (m)"
                                        type="number" min={5} max={2000}
                                        value={approveCorridorWidthM}
                                        onChange={(e) => setApproveCorridorWidthM(Number(e.target.value))}
                                        wrapperClassName="w-full"
                                    />
                                    <p className="text-[11px] text-muted mt-1">Defaults to 50m — how wide the corridor is on either side of the path.</p>
                                </div>
                            ) : (
                                <div>
                                    <Input
                                        id="approveRadiusM"
                                        label="Radius (m)"
                                        type="number" min={5} max={2000}
                                        value={approveRadiusM}
                                        onChange={(e) => setApproveRadiusM(Number(e.target.value))}
                                        wrapperClassName="w-full"
                                    />
                                    <p className="text-[11px] text-muted mt-1">How far around this point counts as "inside" the geofence.</p>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end gap-2 mt-5">
                            <Button variant="ghost" onClick={() => setShowAddModal(false)}>Cancel</Button>
                            <Button variant="primary" disabled={!approveType || !approveName.trim() || addGeofence.isPending} onClick={handleApprove}>
                                {addGeofence.isPending ? "Adding…" : "Confirm & Add"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}