
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { type RootState } from "../../../features/store/store";
import { Button } from "../../../shared/ui/Button";
import { toast } from "../../../shared/ui/ToastContext";
import { useAuthData } from "../../../hooks/useAuthData";
import { useEndTrip, useLiveBusLocation, useStartTrip } from "../../../api_services/transport_api/locationLogApi";
import LiveBusTrackingMap from "./LiveBusTrackingMap";
import { useSocket } from "../../../lib/SocketContext";
import { useGetSchoolById } from "../../../api_services/schoolConfig_api/schoolapi";

interface BusTrackerProps {
    busId: string;
}

const PING_INTERVAL_MS = 5000; // throttle: send at most once every 5 seconds

export default function BusTracker({ busId }: BusTrackerProps) {
    const { schoolId } = useSelector((state: RootState) => state.auth);
    const { userId } = useAuthData();
    const { socket, isConnected } = useSocket();

    const { data: schoolData } = useGetSchoolById(schoolId!);
    const currentAcademicYear = schoolData?.currentAcademicYear || "";

    const [tripId, setTripId] = useState<string | null>(null);
    const [tripStatus, setTripStatus] = useState<"idle" | "ongoing" | "ended">("idle");
    const [locationError, setLocationError] = useState<string | null>(null);
    const [isStartingTrip, setIsStartingTrip] = useState(false);

    const { data: liveLocationData,  } = useLiveBusLocation(busId);

    const startTripMutation = useStartTrip();
    const endTripMutation = useEndTrip();

    // tracks the browser's geolocation watch so we can clear it reliably
    const watchIdRef = useRef<number | null>(null);
    // throttle guard — last time we actually emitted a ping
    const lastPingAtRef = useRef<number>(0);

    useEffect(() => {
        if (liveLocationData?.ongoing && liveLocationData?.tripId) {
            setTripId(liveLocationData.tripId);
            setTripStatus("ongoing");
        }
    }, [liveLocationData]);

    // --- Geolocation watch, tied directly to tripStatus ---
    useEffect(() => {
        if (tripStatus !== "ongoing" || !tripId || !socket || !isConnected) {
            return;
        }

        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported on this device.");
            return;
        }

        // guard against StrictMode's dev-only double effect invocation
        // starting a second watch before the first one's cleanup actually completes
        if (watchIdRef.current !== null) {
            return;
        }

        let hasReceivedFix = false; // tracks whether a real position has come through on THIS watch

        watchIdRef.current = navigator.geolocation.watchPosition(
            (position) => {
                hasReceivedFix = true;
                setLocationError(null); // a real fix came through — clear any banner


                const now = Date.now();
                if (now - lastPingAtRef.current < PING_INTERVAL_MS) return; // throttle
                lastPingAtRef.current = now;

                const { latitude, longitude, speed, accuracy } = position.coords;

                socket.emit("location:ping", {
                    tripId,
                    busId,
                    lat: latitude,
                    lng: longitude,
                    speed: speed ?? 0,
                    accuracy: accuracy ?? 0,
                    timestamp: new Date().toISOString(),
                });
                console.log("📍 ping emitted", { tripId, busId, latitude, longitude });
            },
            (error) => {
                console.error("Geolocation error:", error);

                // a watch cancelled (StrictMode cleanup) while its permission prompt was
                // still pending fires PERMISSION_DENIED even when the user never actually denied it.
                // Delay the user-facing toast briefly so a quickly-superseding successful watch can suppress it.
                setTimeout(() => {
                    if (hasReceivedFix) return; // a later/real watch already succeeded — ignore this stale error

                    if (error.code === error.PERMISSION_DENIED) {
                        const message = "Location permission denied. Turn on location access in your browser and device settings — live tracking won't work without it.";
                        toast.error(message);
                        setLocationError(message);
                    } else {
                        const message = "Unable to retrieve your location. Check that location services are turned on.";
                        toast.error(message);
                        setLocationError(message);
                    }
                }, 1000);
            },
            {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: 10000,
            }
        );

        return () => {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
                watchIdRef.current = null;
            }
        };
    }, [tripStatus, tripId, socket, isConnected, busId]);

    // const handleStartTrip = async () => {
    //     try {
    //         const response = await startTripMutation.mutateAsync({
    //             payload: {
    //                 schoolId: schoolId!,
    //                 busId,
    //                 enteredBy: userId!,
    //                 academicYear: currentAcademicYear,
    //             },
    //         });

    //         setTripId(response.tripId);
    //         setTripStatus("ongoing");
    //         toast.success("Trip Started Successfully!");
    //     } catch (error: any) {
    //         toast.error(error.message || "Failed to start trip");
    //     }
    // };


    const handleStartTrip = async () => {
        if (isStartingTrip) return; // guard against double-clicks while check/start is in flight

        if (!navigator.geolocation) {
            const message = "Geolocation is not supported on this device. Cannot start trip.";
            toast.error(message);
            setLocationError(message);
            return;
        }

        setIsStartingTrip(true);

        // one-time check BEFORE hitting the backend — no point creating a trip
        // record if we already know location tracking can't work
        navigator.geolocation.getCurrentPosition(
            async () => {
                // location works — proceed with actually starting the trip
                setLocationError(null);
                try {
                    const response = await startTripMutation.mutateAsync({
                        payload: {
                            schoolId: schoolId!,
                            busId,
                            enteredBy: userId!,
                            academicYear: currentAcademicYear,
                        },
                    });

                    setTripId(response.tripId);
                    setTripStatus("ongoing");
                    toast.success("Trip Started Successfully!");
                } catch (error: any) {
                    toast.error(error.message || "Failed to start trip");
                } finally {
                    setIsStartingTrip(false);
                }
            },
            (error) => {
                console.error("Pre-start geolocation check failed:", error);
                const message =
                    error.code === error.PERMISSION_DENIED
                        ? "Location permission is denied. Turn on location access before starting the trip."
                        : "Unable to access your location. Turn on location services before starting the trip.";
                toast.error(message);
                setLocationError(message);
                setIsStartingTrip(false);
                // trip is NOT started — no API call was made
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0,
            }
        );
    };


    const handleEndTrip = async () => {
        if (!tripId) {
            toast.error("No ongoing trip found to end");
            return;
        }

        try {
            await endTripMutation.mutateAsync(tripId);
            toast.success("Trip Ended Successfully!");
            setTripStatus("idle"); // reset so Start Trip becomes clickable again
            setTripId(null);       // clear so the old trip's map doesn't linger
            setLocationError(null);
        } catch (error: any) {
            toast.error(error.message || "Failed to end trip");
        }
    };

    return (
        <div className="w-full flex flex-col gap-4 p-2 sm:p-4">
            <div className="flex flex-col sm:flex-row gap-3 w-full">
                <Button
                    variant="primary"
                    leftIcon="fas fa-play"
                    className="w-full sm:w-auto"
                    onClick={handleStartTrip}
                    // isLoading={startTripMutation.isPending || isLiveLoading}
                    isLoading={isStartingTrip}
                    disabled={isStartingTrip}

                    // disabled={isLiveLoading || tripStatus === "ongoing" || tripStatus === "ended"}
                    // disabled={isLiveLoading || tripStatus === "ongoing"}
                >
                    Start Trip
                </Button>

                <Button
                    variant="danger"
                    leftIcon="fas fa-stop"
                    className="w-full sm:w-auto"
                    onClick={handleEndTrip}
                    isLoading={endTripMutation.isPending}
                    disabled={tripStatus !== "ongoing"}
                >
                    End Trip
                </Button>
            </div>

            {locationError && (
                <div className="w-full flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                    <i className="fas fa-triangle-exclamation mt-0.5"></i>
                    <span>{locationError}</span>
                </div>
            )}


            {/* {tripId && (
                <div className="w-full rounded-xl border border-border overflow-hidden shadow-sm">
                    <LiveBusTrackingMap tripId={tripId} busId={busId} schoolId={schoolId!} />
                </div>
            )} */}

            {tripId ? (
                <div className="w-full rounded-xl border border-border overflow-hidden shadow-sm">
                    <LiveBusTrackingMap tripId={tripId} busId={busId} schoolId={schoolId!} />
                </div>
            ) : (
                <div className="w-full h-[300px] sm:h-[400px] md:h-[450px] rounded-xl border border-dashed border-border bg-surface flex flex-col items-center justify-center gap-3 text-center px-4">
                    <div className="w-14 h-14 rounded-full bg-background border border-border flex items-center justify-center text-muted text-2xl">
                        <i className="fas fa-route"></i>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-foreground">No trip in progress</p>
                        <p className="text-xs text-muted mt-1">Start a trip to begin live location tracking.</p>
                    </div>
                </div>
            )}
        </div>
    );
}