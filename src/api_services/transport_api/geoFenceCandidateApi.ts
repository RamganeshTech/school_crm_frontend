import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";
import type { GeofenceType, IGeofence, IGeofenceLocation, IGeofenceRoutePath } from "./geoFenceApi"; // adjust path to wherever useGetAllGeofences lives

export type GeofenceCandidateKind = "point" | "corridor";

export type GeofenceCandidateStatus =
    | "awaiting_recurrence"
    | "pending"
    | "approved"
    | "rejected";

export interface IGeofenceCandidateTripRef {
    _id: string;
    dailyLogNo?: string;
    tripStartedAt?: string;
}

export interface IGeofenceCandidate {
    _id: string;
    schoolId: string;
    kind: GeofenceCandidateKind;
    geoFenceCandidateNo: string;
    suggestedName: string | null;

    // point only
    location?: IGeofenceLocation;
    radiusM?: number;

    // corridor only
    routePath?: IGeofenceRoutePath;
    corridorWidthM?: number;

    occurrenceCount: number;
    timesAsked: number;

    tripIds: IGeofenceCandidateTripRef[];
    status: GeofenceCandidateStatus;
    classificationId: string | null; // populated as full doc on getById, left as-is here
    resultingGeofenceId: string | null;


    createdAt: string;
    updatedAt: string;
}

export interface IGetGeofenceCandidatesFilters {
    kind?: GeofenceCandidateKind;
    status?: GeofenceCandidateStatus;
}

export interface IAddGeofenceFromCandidatePayload {
    id: string;
    kind: "point" | "corridor";
    type: GeofenceType;
    name: string;
    radiusM?: number;      // point override
    corridorWidthM?: number; // corridor override
}

interface BaseResponse<T> {
    ok: boolean;
    message?: string;
    data?: T;
}

export const GEOFENCE_CANDIDATE_BASE_URL = "/api/transport/geofence-candidate";

// ---------------------------------------------------------------
// GET all (with optional kind / status filters)
// ---------------------------------------------------------------
export const useGetAllGeofenceCandidates = (schoolId: string, filters?: IGetGeofenceCandidatesFilters) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["geofence-candidates", "list", schoolId, filters],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<BaseResponse<IGeofenceCandidate[]>>(
                    `${GEOFENCE_CANDIDATE_BASE_URL}/${schoolId}`,
                    { params: filters }
                );

                if (!data.ok) throw new Error(data.message || "Failed to fetch geofence candidates");
                return data.data as IGeofenceCandidate[];
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        enabled: !!schoolId,
    });
};

// ---------------------------------------------------------------
// GET by id
// ---------------------------------------------------------------
export const useGetGeofenceCandidateById = (id: string) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["geofence-candidates", "detail", id],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<BaseResponse<IGeofenceCandidate>>(
                    `${GEOFENCE_CANDIDATE_BASE_URL}/single/${id}`
                );

                if (!data.ok) throw new Error(data.message || "Failed to fetch geofence candidate");
                return data.data as IGeofenceCandidate;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        enabled: !!id,
    });
};

// ---------------------------------------------------------------
// POST add as geofence (approve candidate -> real GeoFence doc)
// ---------------------------------------------------------------
export const useAddGeofenceFromCandidate = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async (payload: IAddGeofenceFromCandidatePayload) => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { id, ...body } = payload;
                const { data } = await Api.post<BaseResponse<IGeofence>>(
                    `${GEOFENCE_CANDIDATE_BASE_URL}/${id}/add-geofence`,
                    body
                );

                if (!data.ok) throw new Error(data.message || "Failed to add geofence from candidate");
                return data.data as IGeofence;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({ queryKey: ["geofence-candidates", "list"] });
            queryClient.invalidateQueries({ queryKey: ["geofence-candidates", "detail", variables.id] });
            queryClient.invalidateQueries({ queryKey: ["geofences", "list"] });
        },
    });
};