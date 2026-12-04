

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import { useSocket } from "../../../lib/SocketContext";
import { useTripLocationHistory } from "../../../api_services/transport_api/locationLogApi";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

// import icon from "leaflet/dist/images/marker-icon.png";
// import iconShadow from "leaflet/dist/images/marker-shadow.png";

// const DefaultIcon = L.icon({
//     iconUrl: icon,
//     shadowUrl: iconShadow,
//     iconSize: [25, 41],
//     iconAnchor: [12, 41],
// });

// L.Marker.prototype.options.icon = DefaultIcon;
const busIcon = new L.Icon({
    iconUrl:
        "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="8" fill="#2563eb" stroke="#ffffff" stroke-width="3"/>
            </svg>
        `),
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});

interface LocationPoint {
    lat: number;
    lng: number;
}

interface LiveBusTrackingMapProps {
    tripId: string;
    busId: string;
    schoolId: string;
}

function RecenterMap({ position }: { position: LocationPoint }) {
    const map = useMap();
    useEffect(() => {
        map.setView(position, map.getZoom());
    }, [position, map]);
    return null;
}

export default function LiveBusTrackingMap({ tripId, busId, schoolId }: LiveBusTrackingMapProps) {
    const { socket, isConnected } = useSocket();
    const [route, setRoute] = useState<LocationPoint[]>([]);
    const [currentPosition, setCurrentPosition] = useState<LocationPoint | null>(null);


    const { data, isLoading } = useTripLocationHistory(schoolId, tripId);


    // seed route + marker from saved history on mount
    useEffect(() => {
        const history = data?.data?.route;
        if (history && history.length > 0) {
            const points = history.map((p: any) => ({ lat: p.lat, lng: p.lng }));
            setRoute(points);
            setCurrentPosition(points[points.length - 1]);
        }
    }, [data]);

    // join the bus-specific room so you only get pings for this bus,
    // and leave it on unmount so you don't keep listening after navigating away
    useEffect(() => {
        if (!socket || !isConnected || !busId) return;

        const room = `bus:${busId}`;
        socket.emit("join", room);

        return () => {
            socket.emit("leave", room);
        };
    }, [socket, isConnected, busId]);

    // listen for live updates
    useEffect(() => {
        if (!socket) return;

        const handleLocationUpdate = (payload: any) => {
            console.log("📡 location:update received", payload);
            console.log("busId match check:", payload.busId, busId, payload.busId === busId);
            if (payload.busId !== busId) return;

            const point = { lat: payload.lat, lng: payload.lng };
            setCurrentPosition(point);
            setRoute((prev) => [...prev, point]);
        };

        socket.on("location:update", handleLocationUpdate);

        return () => {
            socket.off("location:update", handleLocationUpdate);
        };
    }, [socket, busId]);

    if (isLoading) {
        return (
            <div className="w-full h-[300px] sm:h-[400px] flex items-center justify-center bg-surface">
                <i className="fas fa-circle-notch fa-spin text-primary text-2xl"></i>
            </div>
        );
    }

    // if (isError || !currentPosition) {
        if (!currentPosition) {

        return (
            <div className="w-full h-[300px] sm:h-[400px] flex flex-col items-center justify-center bg-surface text-muted gap-2 px-4 text-center">
                <i className="fas fa-location-dot text-2xl"></i>
                <p className="text-sm">No location data yet for this trip.</p>
            </div>
        );
    }

    return (
        <div className="w-full h-[300px] sm:h-[400px] md:h-[450px]">
            <MapContainer
                center={currentPosition}
                zoom={15}
                scrollWheelZoom={true}
                className="w-full h-full"
            >
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {/* <Marker position={currentPosition} /> */}
                <Marker position={currentPosition} icon={busIcon} />
                {route.length > 1 && <Polyline positions={route} />}
                <RecenterMap position={currentPosition} />
            </MapContainer>
        </div>
    );
}