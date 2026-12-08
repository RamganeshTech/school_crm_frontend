import React, { useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// 🔧 adjust these three to your actual project paths

import {
    useGetAllGeofences,
    useCreateGeofence,
    useUpdateGeofence,
    useDeleteGeofence,
    type IGeofence,
    type GeofenceType,
    type ICreateGeofencePayload,
    type IUpdateGeofencePayload,
} from "../../../api_services/transport_api/geoFenceApi"; // 🔧 adjust to wherever the hooks file you pasted lives
import { useAuthData } from "../../../hooks/useAuthData";
import { Input } from "../../../shared/ui/Input";
import { Button } from "../../../shared/ui/Button";
import { SideModal } from "../../../shared/ui/SideModal";
import { SearchSelect } from "../../../shared/ui/SearchSelect";

/* ============================================================
   Static config
   ============================================================ */
const GEOFENCE_TYPES: GeofenceType[] = [
    "School",
    "Depot",
    "Workshop",
    "Fuel pump",
    "Route stop",
    "Approved halt (meal)",
];

const TYPE_COLOR: Record<GeofenceType, string> = {
    School: "#059669",
    Depot: "#059669",
    Workshop: "#0284C7",
    "Fuel pump": "#0D9488",
    "Route stop": "#4F46E5",
    "Approved halt (meal)": "#D97706",
};

const TYPE_ICON: Record<GeofenceType, string> = {
    School: "fa-school",
    Depot: "fa-warehouse",
    Workshop: "fa-screwdriver-wrench",
    "Fuel pump": "fa-gas-pump",
    "Route stop": "fa-bus",
    "Approved halt (meal)": "fa-utensils",
};

const FALLBACK_CENTER: [number, number] = [13.0827, 80.2707]; // used only when no geofences exist yet

function markerIcon(color: string) {
    return L.divIcon({
        className: "",
        html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:3px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,.45)"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
    });
}

function RecenterMap({ center }: { center: [number, number] }) {
    const map = useMap();
    React.useEffect(() => {
        map.setView(center, map.getZoom());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [center[0], center[1]]);
    return null;
}

/* ============================================================
   Form state shape
   ============================================================ */
interface FormState {
    name: string;
    type: GeofenceType;
    mapsUrl: string;
    radiusM: string; // kept as string for the input, parsed on submit
    activeHoursStart: string;
    activeHoursEnd: string;
    isActive: boolean;
}

const EMPTY_FORM: FormState = {
    name: "",
    type: "Workshop",
    mapsUrl: "",
    radiusM: "",
    activeHoursStart: "",
    activeHoursEnd: "",
    isActive: true,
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

    // const { data: geofences = [], isLoading, isError, refetch } = useGetAllGeofences();
        const { data: geofences = [], isLoading, isError, refetch } = useGetAllGeofences(schoolId ?? "");
    const createMutation = useCreateGeofence();
    const updateMutation = useUpdateGeofence();
    const deleteMutation = useDeleteGeofence();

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
        if (filtered.length) {
            const [lng, lat] = filtered[0].location.coordinates;
            return [lat, lng];
        }
        return FALLBACK_CENTER;
    }, [filtered]);

    const openCreateForm = () => {
        setEditing(null);
        setForm(EMPTY_FORM);
        setFormError("");
        setIsModalOpen(true);
    };

    const openEditForm = (g: IGeofence) => {
        setEditing(g);
        setForm({
            name: g.name,
            type: g.type,
            mapsUrl: g.mapsUrl,
            radiusM: String(g.radiusM),
            activeHoursStart: g.activeHours?.start || "",
            activeHoursEnd: g.activeHours?.end || "",
            isActive: g.isActive,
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
        if (!form.mapsUrl.trim()) return setFormError("Paste a Google Maps link");

        const activeHours =
            form.activeHoursStart && form.activeHoursEnd
                ? { start: form.activeHoursStart, end: form.activeHoursEnd }
                : undefined;

        try {
            if (editing) {
                const payload: IUpdateGeofencePayload = {
                    name: form.name,
                    mapsUrl: form.mapsUrl.trim(),
                    radiusM: form.radiusM ? Number(form.radiusM) : undefined,
                    activeHours,
                    isActive: form.isActive,
                };

                await updateMutation.mutateAsync({ schoolId, id: editing._id, payload });
                showToast("Geofence updated");
            } else {
                const payload: ICreateGeofencePayload = {
                    schoolId,
                    name: form.name,
                    type: form.type,
                    mapsUrl: form.mapsUrl.trim(),
                    radiusM: form.radiusM ? Number(form.radiusM) : undefined,
                    activeHours,
                };
                await createMutation.mutateAsync(payload);
                showToast("Geofence created");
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
        <div className="p-2 space-y-6 bg-background h-full">
            {/* ---------------- Header ---------------- */}
            {/* <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"> */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-1.5 mb-2  border-b-2 border-border">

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
                <div className="order-1 bg-surface border border-border rounded-xl  shadow-sm h-[380px] lg:h-[620px]">
                    <MapContainer center={mapCenter} zoom={14} style={{ width: "100%", height: "100%" }}>
                        <RecenterMap center={mapCenter} />
                        <TileLayer
                            attribution='&copy; OpenStreetMap contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {filtered.map((g) => {
                            const [lng, lat] = g.location.coordinates;
                            const color = TYPE_COLOR[g.type];
                            return (
                                <React.Fragment key={g._id}>
                                    <Circle
                                        center={[lat, lng]}
                                        radius={g.radiusM}
                                        pathOptions={{ color, fillColor: color, fillOpacity: 0.15, weight: 2 }}
                                    />
                                    <Marker position={[lat, lng]} icon={markerIcon(color)}>
                                        <Popup>
                                            <div className="text-sm">
                                                <b>{g.name}</b>
                                                <div className="text-xs text-muted">{g.type} · {g.radiusM} m radius</div>
                                            </div>
                                        </Popup>
                                    </Marker>
                                </React.Fragment>
                            );
                        })}
                    </MapContainer>
                </div>

                {/* List */}
                {/* <div className="order-2 space-y-3 max-h-[620px] overflow-y-auto pr-1">
                    {isLoading && (
                        <div className="text-sm text-muted text-center py-10">Loading geofences…</div>
                    )}

                    {!isLoading && filtered.length === 0 && (
                        <div className="bg-surface border border-border rounded-xl p-6 text-center text-sm text-muted">
                            No geofences yet. {canModify ? "Tap \"Add Place\" to create one." : ""}
                        </div>
                    )}
                    
                    */}

                <div className="order-2 space-y-3 max-h-[620px] overflow-y-auto pr-1">
                    {isLoading && (
                        <div className="space-y-3">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div
                                    key={i}
                                    className="bg-surface border border-border rounded-xl p-4 animate-pulse space-y-2"
                                >
                                    <div className="h-4 w-1/3 bg-border rounded" />
                                    <div className="h-3 w-1/2 bg-border rounded" />
                                    <div className="h-3 w-1/4 bg-border rounded" />
                                </div>
                            ))}
                        </div>
                    )}

                    {!isLoading && isError && (
                        <div className="bg-surface border border-border rounded-xl p-6 text-center text-sm space-y-2">
                            <i className="fas fa-triangle-exclamation text-danger text-lg" />
                            <p className="text-muted">Couldn't load geofences.</p>
                            <button
                                onClick={() => refetch()}
                                className="text-primary text-sm font-medium hover:underline"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {!isLoading && !isError && filtered.length === 0 && (
                        <div className="bg-surface border border-border rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-center">
                            <i className="fas fa-location-dot text-3xl text-muted" />
                            <p className="text-sm text-muted">
                                {hasActiveFilters ? "No geofences match your search or filter." : "No geofences found."}
                            </p>
                            {hasActiveFilters && (
                                <button
                                    onClick={clearFilters}
                                    className="text-primary cursor-pointer text-sm font-medium hover:underline"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    )}

                    {filtered.map((g) => (
                        <div
                            key={g._id}
                            className="bg-surface border border-border rounded-xl p-4 flex items-start gap-3 shadow-sm"
                        >
                            <div
                                className="w-10 h-10 rounded-lg grid place-items-center shrink-0"
                                style={{ background: `${TYPE_COLOR[g.type]}22`, color: TYPE_COLOR[g.type] }}
                            >
                                <i className={`fas ${TYPE_ICON[g.type]}`}></i>
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <b className="text-foreground truncate">{g.name}</b>
                                    {g.isAutoGenerated && (
                                        <span className="text-[10px] font-bold uppercase tracking-wide text-muted bg-background border border-border rounded-full px-2 py-0.5">
                                            Auto
                                        </span>
                                    )}
                                </div>
                                <div className="text-xs text-muted mt-0.5">
                                    {g.type} · {g.radiusM} m radius
                                    {g.activeHours && (
                                        <> · {g.activeHours.start}–{g.activeHours.end}</>
                                    )}
                                </div>
                                {g?.mapsUrl && <a
                                    href={g.mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs cursor-pointer text-primary hover:underline mt-1"
                                >
                                    <i className="fas fa-arrow-up-right-from-square text-[10px]"></i>
                                    Open in Google Maps
                                </a>}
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
                    <Input
                        id="geofenceName"
                        label="Name"
                        placeholder="e.g., Sri Murugan Auto Works"
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        required
                    />

                    {/* <div>
                        <label className="block text-sm font-medium text-foreground mb-1.5">Type</label>
                        <select
                            value={form.type}
                            disabled={!!editing} // type isn't editable once created — location/tag depend on it
                            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as GeofenceType }))}
                            className="w-full rounded-lg border border-border bg-surface text-foreground text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-soft disabled:opacity-60"
                        >
                            {GEOFENCE_TYPES.filter((t) => t !== "Route stop").map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </div> */}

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
                            label={"Type"}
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
                        placeholder="Auto-set by type if left blank"
                        value={form.radiusM}
                        onChange={(e) => setForm((f) => ({ ...f, radiusM: e.target.value }))}
                    />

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
        </div>
    );
}