import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";

// ---------- Types ----------
export interface IThresholds {
    pingIntervalMovingSec: number;
    pingIntervalStationarySec: number;
    haltRadiusM: number;
    haltMinDurationMin: number;
    routeStopGeofenceRadiusM: number;
    breakNudgeFirstMin: number;
    breakNudgeSecondMin: number;
    breakFlagMin: number;
    autoCloseDepotMin: number;
    routeCorridorWidthM: number;
    adherenceFlagPct: number;
    fuelEfficiencyDeviationPct: number;
    odometerGpsGapPct: number;
    maxTripHours: number;
    escalateUnansweredHours: number;
    learningPeriodSchoolDays: number;

    // Anomaly / data-quality signals
    gpsGapFlagMin: number;
    haltSpeedKmh: number;
    minPingsForNoMovementFlag: number;

    // Route/geofence candidate detection
    minRecurrenceForRouteSuggestion: number;
    minUnmatchedCorridorKm: number;
    minUnmatchedPointDwellMin: number;
    unmatchedPointMaxPathM: number;
    defaultCorridorWidthM: number;
    defaultPointRadiusM: number;
    candidateMergeRadiusM: number;

    // Auto start/stop (geofence-based)
    minVehicleSpeedKmh: number;
    minTripDurationMin: number;

}

export interface IMisuseWeights {
    trackerVsPhoneMismatch: number;
    corridorAdherenceAndStops: number;
    motionSignature: number;
    deviceSignals: number;
    rosterSignals: number;
}

export interface ILearnedRouteProfile {
    _id: string;
    routeId: string;
    stopDwellP95Min: number | null;
    speedBandMinKmh: number | null;
    speedBandMaxKmh: number | null;
    sampleSize: number;
    learnedAt: string | null;
}

export interface ITransportDetectionConfig {
    _id: string;
    schoolId: string;
    thresholds: IThresholds;
    misuseWeights: IMisuseWeights;
    learnedPerRoute: ILearnedRouteProfile[];
    version: number;
    updatedBy: string | null;
    createdAt: string;
    updatedAt: string;
}

interface BaseResponse<T> {
    success: boolean;
    message?: string;
    data?: T;
}

// ---------- GET ----------

export const useGetDetectionConfig = () => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["transport-detection-config"],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<BaseResponse<ITransportDetectionConfig>>(
                    "/api/transport/transport-detection"
                );

                if (!data.success) throw new Error(data.message || "Failed to fetch detection config");
                return data.data as ITransportDetectionConfig;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
    });
};

// ---------- UPDATE ----------

export const useUpdateDetectionConfig = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async (payload: { thresholds?: Partial<IThresholds>; misuseWeights?: Partial<IMisuseWeights> }) => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.put<BaseResponse<ITransportDetectionConfig>>(
                    "/api/transport/transport-detection",
                    payload
                );

                if (!data.success) throw new Error(data.message || "Failed to update detection config");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["transport-detection-config"] });
        },
    });
};

// ---------- RESET ----------

export const useResetDetectionConfig = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.post<BaseResponse<ITransportDetectionConfig>>(
                    "/api/transport/transport-detection/reset"
                );

                if (!data.success) throw new Error(data.message || "Failed to reset detection config");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["transport-detection-config"] });
        },
    });
};