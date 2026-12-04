import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import type { UserRole } from "../../features/slices/authSlice";

interface BaseResponse<T> {
    ok: boolean;
    message?: string;
    data?: T;
}



const TRIP_ROLES:UserRole[] = ["administrator", "correspondent", "principal", "viceprincipal", "accountant"];
const DRIVER_ROLE:UserRole[] = ["driver"];

// ---------- 1. START TRIP ----------
export const useStartTrip = () => {
    const { currentRole } = useAuthData();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ payload }: { payload: { schoolId: string; busId: string; enteredBy: string; academicYear: string } }) => {
            try {
                checkPermission(currentRole, DRIVER_ROLE);

                const { data } = await Api.post(`/api/transport/location-log/trips/start`, payload);

                if (!data.ok && data.ok !== undefined) throw new Error(data.message || "Failed to start trip");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        onSuccess: (_, { payload }) => {
            queryClient.invalidateQueries({ queryKey: ["live-bus-location", payload.busId] });
        },
    });
};

// ---------- 2. END TRIP ----------

export const useEndTrip = () => {
    const { currentRole } = useAuthData();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (tripId: string) => {
            try {
                checkPermission(currentRole, DRIVER_ROLE);

                const { data } = await Api.post(`/api/transport/location-log/trips/${tripId}/end`);

                if (!data.ok) throw new Error(data.message || "Failed to end trip");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["live-bus-location", data?.trip?.busId] });
            queryClient.invalidateQueries({ queryKey: ["trip-location-history", data?.trip?._id] });
        },
    });
};

// ---------- 3. UPDATE ODOMETER ----------

export const useUpdateOdometer = () => {
    const { currentRole } = useAuthData();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ tripId, payload }: { tripId: string; payload: { openingOdometer: number; closingOdometer: number } }) => {
            try {
                checkPermission(currentRole, [...TRIP_ROLES, ...DRIVER_ROLE]);

                const { data } = await Api.patch(`/api/transport/location-log/trips/${tripId}/odometer`, payload);

                if (!data.ok) throw new Error(data.message || "Failed to update odometer");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["daily-trip-logs-infinite"] });
            queryClient.invalidateQueries({ queryKey: ["trip-location-history", data?.trip?._id] });
        },
    });
};

// ---------- 4. GET LIVE BUS LOCATION ----------
interface LiveBusLocationResponse {
    ok: boolean;
    ongoing: boolean;
    message?: string;
    tripId?: string;
    busId?: string;
    location?: any;
    trackedKm?: number;
    tripStartedAt?: string;
}

export const useLiveBusLocation = (busId: string, enabled = true) => {
    const { currentRole } = useAuthData();

    return useQuery<LiveBusLocationResponse>({
        queryKey: ["live-bus-location", busId],
        queryFn: async () => {
            checkPermission(currentRole, [...TRIP_ROLES, "parent" ,...DRIVER_ROLE]);
            const { data } = await Api.get(`/api/transport/location-log/trips/live/${busId}`);
            if (!data.ok) throw new Error(data.message || "Failed to fetch live location");
            return data;
        },
        enabled: enabled && !!busId,
        refetchOnWindowFocus: false,

    });
};


// ---------- 5. GET TRIP LOCATION HISTORY ----------

export const useTripLocationHistory = (schoolId: string, tripId: string, enabled = true) => {
    const { currentRole } = useAuthData();

    return useQuery<BaseResponse<any>>({
        queryKey: ["trip-location-history", tripId],
        queryFn: async () => {
            checkPermission(currentRole, [...TRIP_ROLES, "parent"]);

            const { data } = await Api.get(`/api/transport/location-log/trips/location-history/${schoolId}/${tripId}`);

            if (!data.ok) throw new Error(data.message || "Failed to fetch location history");
            return data;
        },
        enabled: enabled && !!schoolId && !!tripId,
        refetchOnWindowFocus: false,
    });
};