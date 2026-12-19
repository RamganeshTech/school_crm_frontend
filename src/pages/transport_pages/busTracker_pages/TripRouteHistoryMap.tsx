import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
// import markerIcon from "leaflet/dist/images/marker-icon.png";
// import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { useTripLocationHistory } from "../../../api_services/transport_api/locationLogApi";
import { endIcon, startIcon } from "./TripRouteHistoryPlayerMap";

// L.Icon.Default.mergeOptions({
//     iconRetinaUrl: markerIcon2x,
//     iconUrl: markerIcon,
//     shadowUrl: markerShadow,
// });

interface TripRouteHistoryMapProps {
    tripId: string;
    schoolId: string;
}

export default function TripRouteHistoryMap({ tripId, schoolId }: TripRouteHistoryMapProps) {
    const { data, isLoading, isError } = useTripLocationHistory(schoolId, tripId);

    const route = data?.data?.route || [];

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
    const endPoint = route[route.length - 1];

    return (
        <div className="w-full h-[300px] sm:h-[400px] md:h-[450px]">
            <MapContainer
                center={endPoint}
                zoom={14}
                scrollWheelZoom={true}
                className="w-full h-full"
            >
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {/* <Marker position={startPoint} />
                <Marker position={endPoint} /> */}
                <Marker position={startPoint} icon={startIcon} />
                <Marker position={endPoint} icon={endIcon} />
                <Polyline positions={route} />
            </MapContainer>
        </div>
    );
}