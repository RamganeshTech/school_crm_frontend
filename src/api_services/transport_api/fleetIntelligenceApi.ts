import { useQuery } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";

// ---------- Types ----------

export type DateRangeType = "today" | "week" | "month" | "year" | "custom";

export interface IFleetKpis {
    totalGpsKm: number;
    tripsLogged: number;
    avgKmPerTrip: number;
}

export interface IKmDiscrepancyBus {
    _id: string;
    busNumber: string;
    registrationNo: string;
}

export interface IKmDiscrepancyRow {
    tripId: string;
    busId: IKmDiscrepancyBus | string;
    date: string; // ISO Date string
    kmRun: number;
    trackedKm: number;
    gapKm: number;
    gapPct: number;
    flagged: boolean;
}

interface BaseResponse<T> {
    ok: boolean;
    message?: string;
    data?: T;
}

interface FleetKpisResponse extends BaseResponse<IFleetKpis> {
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
}

interface KmDiscrepancyResponse extends BaseResponse<IKmDiscrepancyRow[]> {
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
    thresholdPct: number;
    flaggedCount: number;
}

export interface IFleetIntelligenceParams {
    schoolId: string;
    rangeType?: DateRangeType;
    startDate?: string;
    endDate?: string;
}

// ---------- GET: Fleet KPIs ----------

export const useGetFleetKpis = (params: IFleetIntelligenceParams, enabled: boolean = true) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["fleet-kpis", params],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<FleetKpisResponse>("/api/transport/fleet-intelligence/kpis", {
                    params,
                });

                if (!data.ok) throw new Error(data.message || "Failed to fetch fleet KPIs");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        enabled: enabled && !!params.schoolId,
    });
};

// ---------- GET: Km Discrepancy Report ----------

export const useGetKmDiscrepancyReport = (params: IFleetIntelligenceParams, enabled: boolean = true) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["km-discrepancy-report", params],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<KmDiscrepancyResponse>(
                    "/api/transport/fleet-intelligence/km-discrepancy",
                    { params }
                );

                if (!data.ok) throw new Error(data.message || "Failed to fetch km discrepancy report");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        enabled: enabled && !!params.schoolId,
    });
};


// ---------- Types: Km Comparison Summary ----------

export interface IKmComparisonSummary {
    totalKmRun: number;
    totalTrackedKm: number;
    tripsCompared: number;
}

interface KmComparisonSummaryResponse extends BaseResponse<IKmComparisonSummary> {
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
}

// ---------- GET: Km Comparison Summary ----------

export const useGetKmComparisonSummary = (params: IFleetIntelligenceParams, enabled: boolean = true) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["km-comparison-summary", params],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<KmComparisonSummaryResponse>(
                    "/api/transport/fleet-intelligence/km-comparison-summary",
                    { params }
                );

                if (!data.ok) throw new Error(data.message || "Failed to fetch km comparison summary");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        enabled: enabled && !!params.schoolId,
    });
};

// ---------- Types: Fleet Watchlist ----------

export interface IFleetWatchlistEntry {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    driverNames: string;
    trips: number;
    kmplGps: number | null;
    kmplOdometer: number | null;
    gapPct: number | null;
    flagged: boolean;
    adherencePct: number | null; // not computed yet — always null for now
    risk: number;
    openFlags: number; // placeholder — always 0 until Classifications exists
}

interface FleetWatchlistResponse extends BaseResponse<IFleetWatchlistEntry[]> {
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
    deviationThresholdPct: number;
}

// ---------- GET: Fleet Watchlist ----------

export const useGetFleetWatchlist = (params: IFleetIntelligenceParams, enabled: boolean = true) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["fleet-watchlist", params],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<FleetWatchlistResponse>(
                    "/api/transport/fleet-intelligence/watchlist",
                    { params }
                );

                if (!data.ok) throw new Error(data.message || "Failed to fetch fleet watchlist");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        enabled: enabled && !!params.schoolId,
    });
};