


// import { useMemo, useState } from 'react';
// import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
// import L, { type LatLngExpression, type LatLngBoundsExpression } from 'leaflet';
// import 'leaflet/dist/leaflet.css';
// import type { RangeType } from './BusAnalyticsMain';
// import { useGetBusTravelledRoutes } from '../../../../api_services/transport_api/dailyTripLogApi';
// import { endIcon, startIcon } from '../../busTracker_pages/TripRouteHistoryPlayerMap';

// interface BusTravelledRoutesMapProps {
//     busId: string;
//     dateParams: { rangeType: RangeType; startDate?: string; endDate?: string };
// }

// type RoutePath = {
//     routeId: string;
//     coordinates: [number, number][];
//     startPoint: [number, number];
//     endPoint: [number, number];
//     frequency: number;
//     tripIds: string[];
//     lastTravelledAt: string | null;
// };

// const ROUTE_COLORS = [
//     '#4F46E5', '#DC2626', '#059669', '#D97706', '#7C3AED',
//     '#0891B2', '#DB2777', '#65A30D', '#EA580C', '#0284C7',
// ];
// function colorForIndex(i: number) {
//     if (i < ROUTE_COLORS.length) return ROUTE_COLORS[i];
//     const hue = (i * 47) % 360;
//     return `hsl(${hue}, 70%, 45%)`;
// }

// function FitToBounds({ bounds }: { bounds: LatLngBoundsExpression | null }) {
//     const map = useMap();
//     useMemo(() => {
//         if (bounds) map.fitBounds(bounds, { padding: [24, 24] });
//     }, [bounds, map]);
//     return null;
// }

// function ScrollZoomOnFocus() {
//     const map = useMap();
//     useMemo(() => {
//         map.scrollWheelZoom.disable();
//         const container = map.getContainer();
//         const enable = () => map.scrollWheelZoom.enable();
//         const disable = () => map.scrollWheelZoom.disable();
//         container.addEventListener('mouseenter', enable);
//         container.addEventListener('mouseleave', disable);
//         container.addEventListener('click', enable);
//         return () => {
//             container.removeEventListener('mouseenter', enable);
//             container.removeEventListener('mouseleave', disable);
//             container.removeEventListener('click', enable);
//         };
//     }, [map]);
//     return null;
// }

// export default function BusTravelledRoutesMap({ busId, dateParams }: BusTravelledRoutesMapProps) {
//     const { data, isLoading, isError } = useGetBusTravelledRoutes(busId, dateParams);
//     const [activeRouteId, setActiveRouteId] = useState<string | null>(null);

//     const { paths, bounds } = useMemo(() => {
//         if (!data || !data.paths?.length) {
//             return { paths: [] as RoutePath[], bounds: null as LatLngBoundsExpression | null };
//         }
//         const routePaths: RoutePath[] = data.paths;
//         const allLatLngs: LatLngExpression[] = routePaths.flatMap((p) => p.coordinates);
//         return { paths: routePaths, bounds: L.latLngBounds(allLatLngs) };
//     }, [data]);

//     if (isLoading) {
//         return (
//             <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4 animate-pulse">
//                 <div className="h-4 w-40 bg-border/60 rounded"></div>
//                 <div className="h-[320px] sm:h-[420px] w-full bg-background border border-border/60 rounded-lg"></div>
//             </div>
//         );
//     }

//     if (isError || !data) {
//         return (
//             <div className="bg-surface border border-border rounded-xl p-6 text-center text-danger text-sm shadow-sm">
//                 Failed to load travelled routes.
//             </div>
//         );
//     }

//     const defaultCenter: LatLngExpression = [13.0827, 80.2707];

//     return (
//         <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">
//             <div className="flex items-center justify-between flex-wrap gap-2">
//                 <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
//                     <i className="fas fa-map-location-dot text-primary"></i>
//                     Travelled Routes
//                 </h4>
//                 <span className="text-[11px] text-muted">
//                     {data.totalTrips} trips · {paths.length} distinct route{paths.length === 1 ? '' : 's'}
//                 </span>
//             </div>

//             {paths.length === 0 ? (
//                 <div className="h-[320px] sm:h-[420px] w-full flex flex-col items-center justify-center gap-2 text-center bg-background border border-border/60 rounded-lg">
//                     <i className="fas fa-map-location-dot text-3xl text-muted/50"></i>
//                     <p className="text-sm font-medium text-foreground">No routes to show</p>
//                     <p className="text-xs text-muted px-6">
//                         This bus has no GPS trip data for the selected date range. Try a wider range or check back after the next trip.
//                     </p>
//                 </div>
//             ) : (
//                 <>
//                     <div className="h-[320px] sm:h-[420px] w-full rounded-lg overflow-hidden border border-border/60">
//                         <MapContainer
//                             center={defaultCenter}
//                             zoom={13}
//                             scrollWheelZoom={false}
//                             style={{ height: '100%', width: '100%' }}
//                         >
//                             <TileLayer
//                                 url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//                                 attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
//                             />
//                             <FitToBounds bounds={bounds} />
//                             <ScrollZoomOnFocus />

//                             {paths.map((p, i) => {
//                                 const color = colorForIndex(i);
//                                 const isActive = activeRouteId === p.routeId;
//                                 return (
//                                     <Polyline
//                                         key={p.routeId}
//                                         positions={p.coordinates as LatLngExpression[]}
//                                         pathOptions={{
//                                             color,
//                                             weight: isActive ? 6 : 4,
//                                             opacity: isActive ? 1 : 0.8,
//                                         }}
//                                         eventHandlers={{ click: () => setActiveRouteId(p.routeId) }}
//                                     >
//                                         <Popup>
//                                             <div className="text-xs">
//                                                 <b>{p.routeId}</b>
//                                                 <br />
//                                                 Travelled <b>{p.frequency}</b> time{p.frequency === 1 ? '' : 's'}
//                                                 <br />
//                                                 {p.lastTravelledAt && (
//                                                     <>Last: {new Date(p.lastTravelledAt).toLocaleDateString()}</>
//                                                 )}
//                                             </div>
//                                         </Popup>
//                                     </Polyline>
//                                 );
//                             })}

//                             {paths.map((p) => (
//                                 <Marker key={`${p.routeId}-start`} position={p.startPoint} icon={startIcon} />
//                             ))}
//                             {paths.map((p) => (
//                                 <Marker key={`${p.routeId}-end`} position={p.endPoint} icon={endIcon} />
//                             ))}
//                         </MapContainer>
//                     </div>

//                     <div className="flex flex-wrap gap-2">
//                         {paths.map((p, i) => (
//                             <button
//                                 key={p.routeId}
//                                 onClick={() => setActiveRouteId(p.routeId)}
//                                 className={`flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md border transition ${
//                                     activeRouteId === p.routeId ? 'border-primary bg-primary/10' : 'border-border/60'
//                                 }`}
//                             >
//                                 <span
//                                     className="inline-block w-3 h-3 rounded-full"
//                                     style={{ background: colorForIndex(i) }}
//                                 ></span>
//                                 {p.routeId} · {p.frequency}×
//                             </button>
//                         ))}
//                     </div>
//                 </>
//             )}
//         </div>
//     );
// } 


import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L, { type LatLngExpression, type LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { RangeType } from './BusAnalyticsMain';
import { useGetBusTravelledRoutes } from '../../../../api_services/transport_api/dailyTripLogApi';
import { endIcon, startIcon, currentIcon } from '../../busTracker_pages/TripRouteHistoryPlayerMap';

interface BusTravelledRoutesMapProps {
    busId: string;
    dateParams: { rangeType: RangeType; startDate?: string; endDate?: string };
}

type RoutePath = {
    routeId: string;
    coordinates: [number, number][];
    startPoint: [number, number];
    endPoint: [number, number];
    frequency: number;
    tripIds: string[];
    lastTravelledAt: string | null;
};

const ROUTE_COLORS = [
    '#4F46E5', '#DC2626', '#059669', '#D97706', '#7C3AED',
    '#0891B2', '#DB2777', '#65A30D', '#EA580C', '#0284C7',
];
function colorForIndex(i: number) {
    if (i < ROUTE_COLORS.length) return ROUTE_COLORS[i];
    const hue = (i * 47) % 360;
    return `hsl(${hue}, 70%, 45%)`;
}

function FitToBounds({ bounds }: { bounds: LatLngBoundsExpression | null }) {
    const map = useMap();
    useMemo(() => {
        if (bounds) map.fitBounds(bounds, { padding: [24, 24] });
    }, [bounds, map]);
    return null;
}

function ScrollZoomOnFocus() {
    const map = useMap();
    useMemo(() => {
        map.scrollWheelZoom.disable();
        const container = map.getContainer();
        const enable = () => map.scrollWheelZoom.enable();
        const disable = () => map.scrollWheelZoom.disable();
        container.addEventListener('mouseenter', enable);
        container.addEventListener('mouseleave', disable);
        container.addEventListener('click', enable);
        return () => {
            container.removeEventListener('mouseenter', enable);
            container.removeEventListener('mouseleave', disable);
            container.removeEventListener('click', enable);
        };
    }, [map]);
    return null;
}

// Walks a coordinate list by cumulative straight-line distance and returns the
// lat/lng at fraction t (0..1) along it — good enough for marker animation at
// this scale (we're not doing distance maths here, just visual interpolation).
function pointAtFraction(coords: [number, number][], t: number): [number, number] | null {
    if (!coords.length) return null;
    if (coords.length === 1) return coords[0];

    const segLens: number[] = [];
    let total = 0;
    for (let i = 0; i < coords.length - 1; i++) {
        const [lat1, lng1] = coords[i];
        const [lat2, lng2] = coords[i + 1];
        const d = Math.hypot(lat2 - lat1, lng2 - lng1);
        segLens.push(d);
        total += d;
    }
    if (total === 0) return coords[0];

    const target = total * Math.min(1, Math.max(0, t));
    let covered = 0;
    for (let i = 0; i < segLens.length; i++) {
        const segLen = segLens[i];
        if (covered + segLen >= target) {
            const remain = target - covered;
            const ratio = segLen === 0 ? 0 : remain / segLen;
            const [lat1, lng1] = coords[i];
            const [lat2, lng2] = coords[i + 1];
            return [lat1 + (lat2 - lat1) * ratio, lng1 + (lng2 - lng1) * ratio];
        }
        covered += segLen;
    }
    return coords[coords.length - 1];
}

export default function BusTravelledRoutesMap({ busId, dateParams }: BusTravelledRoutesMapProps) {
    const { data, isLoading, isError } = useGetBusTravelledRoutes(busId, dateParams);
    const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
    const [progress, setProgress] = useState(0); // 0..100
    const [isPlaying, setIsPlaying] = useState(false);
    const playTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    const { paths, bounds } = useMemo(() => {
        if (!data || !data.paths?.length) {
            return { paths: [] as RoutePath[], bounds: null as LatLngBoundsExpression | null };
        }
        const routePaths: RoutePath[] = data.paths;
        const allLatLngs: LatLngExpression[] = routePaths.flatMap((p) => p.coordinates);
        return { paths: routePaths, bounds: L.latLngBounds(allLatLngs) };
    }, [data]);

    const activePath = useMemo(
        () => paths.find((p) => p.routeId === activeRouteId) || null,
        [paths, activeRouteId]
    );

    const markerPosition = useMemo(() => {
        if (!activePath) return null;
        return pointAtFraction(activePath.coordinates, progress / 100);
    }, [activePath, progress]);

    // Reset playback whenever the selected route changes
    useEffect(() => {
        stopPlayback();
        setProgress(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeRouteId]);

    useEffect(() => {
        return () => stopPlayback(); // cleanup on unmount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function stopPlayback() {
        if (playTimer.current) {
            clearInterval(playTimer.current);
            playTimer.current = null;
        }
        setIsPlaying(false);
    }

    function togglePlay() {
        if (!activePath) return;
        if (isPlaying) {
            stopPlayback();
            return;
        }
        setIsPlaying(true);
        if (progress >= 100) setProgress(0); // restart from the beginning if it already finished
        playTimer.current = setInterval(() => {
            setProgress((prev) => {
                const next = prev + 1;
                if (next >= 100) {
                    stopPlayback();
                    return 100;
                }
                return next;
            });
        }, 60); // ~6s for the full route, adjust for faster/slower playback
    }

    function selectRoute(routeId: string) {
        setActiveRouteId(routeId);
    }

    if (isLoading) {
        return (
            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4 animate-pulse">
                <div className="h-4 w-40 bg-border/60 rounded"></div>
                <div className="h-[320px] sm:h-[420px] w-full bg-background border border-border/60 rounded-lg"></div>
            </div>
        );
    }

    if (isError || !data) {
        return (
            <div className="bg-surface border border-border rounded-xl p-6 text-center text-danger text-sm shadow-sm">
                Failed to load travelled routes.
            </div>
        );
    }

    const defaultCenter: LatLngExpression = [13.0827, 80.2707];

    return (
        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <i className="fas fa-map-location-dot text-primary"></i>
                    Travelled Routes
                </h4>
                <span className="text-[11px] text-muted">
                    {data.totalTrips} trips · {paths.length} distinct route{paths.length === 1 ? '' : 's'}
                </span>
            </div>

            {paths.length === 0 ? (
                <div className="h-[320px] sm:h-[420px] w-full flex flex-col items-center justify-center gap-2 text-center bg-background border border-border/60 rounded-lg">
                    <i className="fas fa-map-location-dot text-3xl text-muted/50"></i>
                    <p className="text-sm font-medium text-foreground">No routes to show</p>
                    <p className="text-xs text-muted px-6">
                        This bus has no GPS trip data for the selected date range. Try a wider range or check back after the next trip.
                    </p>
                </div>
            ) : (
                <>
                    <div className="h-[320px] sm:h-[420px] w-full rounded-lg overflow-hidden border border-border/60">
                        <MapContainer
                            center={defaultCenter}
                            zoom={13}
                            scrollWheelZoom={false}
                            style={{ height: '100%', width: '100%' }}
                        >
                            <TileLayer
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            />
                            <FitToBounds bounds={bounds} />
                            <ScrollZoomOnFocus />

                            {paths.map((p, i) => {
                                const color = colorForIndex(i);
                                const isActive = activeRouteId === p.routeId;
                                return (
                                    <Polyline
                                        key={p.routeId}
                                        positions={p.coordinates as LatLngExpression[]}
                                        pathOptions={{
                                            color,
                                            weight: isActive ? 6 : 4,
                                            opacity: isActive ? 1 : 0.75,
                                        }}
                                        eventHandlers={{ click: () => selectRoute(p.routeId) }}
                                    >
                                        <Popup>
                                            <div className="text-xs">
                                                <b>{p.routeId}</b>
                                                <br />
                                                Travelled <b>{p.frequency}</b> time{p.frequency === 1 ? '' : 's'}
                                                <br />
                                                {p.lastTravelledAt && (
                                                    <>Last: {new Date(p.lastTravelledAt).toLocaleDateString()}</>
                                                )}
                                            </div>
                                        </Popup>
                                    </Polyline>
                                );
                            })}

                            {paths.map((p) => (
                                <Marker key={`${p.routeId}-start`} position={p.startPoint} icon={startIcon} />
                            ))}
                            {paths.map((p) => (
                                <Marker key={`${p.routeId}-end`} position={p.endPoint} icon={endIcon} />
                            ))}

                            {activePath && markerPosition && (
                                <Marker position={markerPosition} icon={currentIcon} zIndexOffset={1000} />
                            )}
                        </MapContainer>
                    </div>

                    {/* Route picker legend */}
                    <div className="flex flex-wrap gap-2">
                        {paths.map((p, i) => (
                            <button
                                key={p.routeId}
                                onClick={() => selectRoute(p.routeId)}
                                className={`flex cursor-pointer items-center gap-1.5 text-[11px] px-2 py-1 rounded-md border transition ${
                                    activeRouteId === p.routeId ? 'border-primary bg-primary/10' : 'border-border/60'
                                }`}
                            >
                                <span
                                    className="inline-block w-3 h-3 rounded-full"
                                    style={{ background: colorForIndex(i) }}
                                ></span>
                                {p.routeId} · {p.frequency}×
                            </button>
                        ))}
                    </div>

                    {/* Player */}
                    {!activeRouteId ? (
                        <div className="flex items-center gap-2 text-xs text-muted bg-background border border-border/60 rounded-lg px-3 py-2">
                            <i className="fas fa-circle-info text-primary"></i>
                            Select a route above (or click a line on the map) to play back how the bus moved along it.
                        </div>
                    ) : (
                        <div className="flex items-center gap-3 bg-background border border-border/60 rounded-lg px-3 py-2.5">
                            <button
                                onClick={togglePlay}
                                className="w-8 h-8 shrink-0 rounded-full bg-primary text-white flex items-center justify-center"
                                aria-label={isPlaying ? 'Pause' : 'Play'}
                            >
                                <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} text-xs`}></i>
                            </button>
                            <input
                                type="range"
                                min={0}
                                max={100}
                                value={progress}
                                onChange={(e) => {
                                    stopPlayback();
                                    setProgress(Number(e.target.value));
                                }}
                                className="flex-1 accent-primary"
                            />
                            <span className="text-[11px] text-muted w-28 text-right shrink-0">
                                {activeRouteId} · {Math.round(progress)}%
                            </span>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}