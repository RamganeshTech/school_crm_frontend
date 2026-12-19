import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L, { type LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

// import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
// import markerIcon from "leaflet/dist/images/marker-icon.png";
// import markerShadow from "leaflet/dist/images/marker-shadow.png";

// import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png?url";
// import markerIcon from "leaflet/dist/images/marker-icon.png?url";
// import markerShadow from "leaflet/dist/images/marker-shadow.png?url";
import { useTripLocationHistory } from "../../../api_services/transport_api/locationLogApi";

import { renderToStaticMarkup } from "react-dom/server";
import { Bus } from "lucide-react";

export function makeBusIcon(color: string) {
    const html = renderToStaticMarkup(
        <div
            style={{
                background: color,
                width: 32,
                height: 32,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 1px 4px rgba(0,0,0,0.4)",
                border: "2px solid white",
            }}
        >
            <Bus size={18} color="white" strokeWidth={2.5} />
        </div>
    );

    return L.divIcon({
        html,
        className: "", // important: clears Leaflet's default marker styling/box
        iconSize: [32, 32],
        iconAnchor: [16, 16], // center the icon on the coordinate
    });
}

export const startIcon = makeBusIcon("#16a34a");   // green = start
export const endIcon = makeBusIcon("#dc2626");     // red = end
export const currentIcon = makeBusIcon("#4F46E5"); // indigo = current/live position

// L.Icon.Default.mergeOptions({
//     iconRetinaUrl: markerIcon2x,
//     iconUrl: markerIcon,
//     shadowUrl: markerShadow,
// });

interface TripRouteHistoryPlayerMapProps {
    tripId: string;
    schoolId: string;
}

// Fixed-step playback. If the API starts returning a timestamp per ping,
// swap this for real elapsed-time pacing (see note at the bottom of the file).
const SPEED_OPTIONS = [
    { label: "0.5x", intervalMs: 600 },
    { label: "1x", intervalMs: 300 },
    { label: "2x", intervalMs: 150 },
    { label: "4x", intervalMs: 75 },
];

function FollowMarker({ position, follow }: { position: LatLngExpression; follow: boolean }) {
    const map = useMap();
    useEffect(() => {
        if (follow) {
            map.panTo(position, { animate: true, duration: 0.3 });
        }
    }, [position, follow, map]);
    return null;
}

export default function TripRouteHistoryPlayerMap({ tripId, schoolId }: TripRouteHistoryPlayerMapProps) {
    const { data, isLoading, isError } = useTripLocationHistory(schoolId, tripId);
    const route = useMemo<LatLngExpression[]>(() => data?.data?.route || [], [data]);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speedIdx, setSpeedIdx] = useState(1); // default 1x
    const [follow, setFollow] = useState(true);

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const lastIndex = route.length - 1;

    const clearTimer = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    };

    // Stop and rewind whenever we switch to a different trip or its route reloads
    useEffect(() => {
        clearTimer();
        setCurrentIndex(0);
        setIsPlaying(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tripId, route.length]);

    useEffect(() => () => clearTimer(), []);

    useEffect(() => {
        if (!isPlaying || lastIndex <= 0) return;

        clearTimer();
        intervalRef.current = setInterval(() => {
            setCurrentIndex((prev) => {
                if (prev >= lastIndex) {
                    clearTimer();
                    setIsPlaying(false);
                    return prev;
                }
                return prev + 1;
            });
        }, SPEED_OPTIONS[speedIdx].intervalMs);

        return clearTimer;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isPlaying, speedIdx, lastIndex]);

    const handlePlayPause = () => {
        if (currentIndex >= lastIndex) setCurrentIndex(0);
        setIsPlaying((p) => !p);
    };

    const handleReset = () => {
        clearTimer();
        setIsPlaying(false);
        setCurrentIndex(0);
    };

    const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
        clearTimer();
        setIsPlaying(false);
        setCurrentIndex(Number(e.target.value));
    };

    if (isLoading) {
        return (
            <div className="w-full h-[300px] sm:h-[400px] flex items-center justify-center bg-surface">
                <i className="fas fa-circle-notch fa-spin text-primary text-2xl"></i>
            </div>
        );
    }

    if (isError || route.length === 0) {
        return (
            <div className="w-full h-[300px] sm:h-[400px] flex flex-col items-center justify-center bg-surface text-muted gap-2 px-4 text-center">
                <i className="fas fa-route text-2xl"></i>
                <p className="text-sm">No route data recorded for this trip.</p>
            </div>
        );
    }

    const startPoint = route[0];
    const endPoint = route[lastIndex];
    const currentPoint = route[currentIndex];
    const traveledPath = route.slice(0, currentIndex + 1);

    return (
        <div className="w-full">
            <div className="w-full h-[300px] sm:h-[400px] md:h-[450px]">
                <MapContainer center={endPoint} zoom={14} scrollWheelZoom={true} className="w-full h-full">
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />

                    {/* Full route, shown faint, so the whole path is visible from the start */}
                    <Polyline positions={route} pathOptions={{ color: "#94a3b8", weight: 3, opacity: 0.5 }} />

                    {/* Portion travelled so far, highlighted */}
                    <Polyline positions={traveledPath} pathOptions={{ color: "#4F46E5", weight: 4 }} />

                    {/* <Marker position={startPoint} />
                    <Marker position={endPoint} />
                    <Marker position={currentPoint} /> */}

                    <Marker position={startPoint} icon={startIcon} />
                    <Marker position={endPoint} icon={endIcon} />
                    <Marker position={currentPoint} icon={currentIcon} />

                    <FollowMarker position={currentPoint} follow={follow} />
                </MapContainer>
            </div>

            <div className="flex flex-wrap items-center gap-3 px-2 py-3">
                <button
                    type="button"
                    onClick={handlePlayPause}
                    className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center"
                    aria-label={isPlaying ? "Pause" : "Play"}
                >
                    <i className={`fas ${isPlaying ? "fa-pause" : "fa-play"}`}></i>
                </button>

                <button
                    type="button"
                    onClick={handleReset}
                    className="w-9 h-9 rounded-full bg-surface text-muted flex items-center justify-center"
                    aria-label="Reset"
                >
                    <i className="fas fa-rotate-left"></i>
                </button>

                <input
                    type="range"
                    min={0}
                    max={lastIndex}
                    value={currentIndex}
                    onChange={handleScrub}
                    className="flex-1 min-w-[120px] accent-primary"
                />

                <select
                    value={speedIdx}
                    onChange={(e) => setSpeedIdx(Number(e.target.value))}
                    className="text-sm border border-line rounded-md px-2 py-1 bg-white"
                >
                    {SPEED_OPTIONS.map((s, i) => (
                        <option key={s.label} value={i}>
                            {s.label}
                        </option>
                    ))}
                </select>

                <label className="flex items-center gap-1 text-xs text-muted">
                    <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
                    Follow
                </label>

                <span className="text-xs text-muted ml-auto">
                    {currentIndex + 1} / {route.length}
                </span>
            </div>
        </div>
    );
}

/*
 * Note on pacing: this steps through `route` at a fixed interval per point
 * (SPEED_OPTIONS), because the current useTripLocationHistory response only
 * gives [lat, lng] pairs with no timestamp attached. That means two pings
 * that were 2 seconds apart in real life and two that were 2 minutes apart
 * play back at the same speed.
 *
 * If /transport/trips/:id/replay (or your location_pings table) can return
 * a `ts` alongside each point, the fix is to compute per-step delays from
 * the real gaps instead of a constant interval:
 *
 *   const gaps = route.map((_, i) =>
 *     i === 0 ? 0 : (pings[i].ts - pings[i - 1].ts) / speedMultiplier
 *   );
 *   // then use setTimeout per-step with gaps[currentIndex] instead of setInterval
 *
 * That would also let you detect and visually mark GPS gaps (per the PDF's
 * "GPS gap > 5 min" rule) during replay instead of silently smoothing over them.
 */