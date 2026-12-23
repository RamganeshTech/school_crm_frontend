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

export interface IFleetWatchlistV1Entry {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    driverId: string;
    driverName: string;
    trips: number;
    gpsKm: number;
    kmplGps: number | null;           // this driver's share of the bus's fuel, by km share
    kmplOdometerBus: number | null;   // bus-level baseline — same for every driver on this bus
    gapPctBus: number | null;
    flaggedBus: boolean;
    adherencePct: number | null;      // % of this driver's pings inside a known geofence circle
    openFlags: number;                // placeholder — always 0 until Classifications/questions are wired in
    risk: number;                     // combines fuel gap + adherence gap + openFlags — see backend for weighting
}

interface FleetWatchlistV1Response extends BaseResponse<IFleetWatchlistV1Entry[]> {
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
    deviationThresholdPct: number;
    totalTrips: number;
}

export const useGetFleetWatchlistV1 = (params: IFleetIntelligenceParams, enabled: boolean = true) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["fleet-watchlist-v1", params], // ← was "fleet-watchlist", collides with v0's key
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<FleetWatchlistV1Response>(
                    "/api/transport/fleet-intelligence/v1/watchlist",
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


export interface IBusStudentEntry {
    studentId: string;
    studentName: string;
    mobileNumber: string | null;
    alternateMobile: string | null;
    fatherName: string | null;
    motherName: string | null;
    className: string | null;
    sectionName: string | null;
};

export interface ITripLogEntry {
    tripId: string;
    dailyLogNo: string | null;
    date: string | null;
    tripStartedAt: string | null;
    tripEndedAt: string | null;
    tripStatus: string;
    trackedKm: number;
    kmRun: number | null;
    openingOdometer: number | null;
    closingOdometer: number | null;
}

export interface IDriverBusTripLogsV1Entry {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    driverId: string;
    driverName: string;
    tripsCount: number;            // how many trips THIS driver drove on THIS bus in range
    trips: ITripLogEntry[];        // every trip for the row, with its dailyLogNo + _id
    students: IBusStudentEntry[];      // NEW
    studentsCount: number;       // NEW
}

interface DriverBusTripLogsV1Response extends BaseResponse<IDriverBusTripLogsV1Entry[]> {
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
    totalTrips: number;
    totalRows: number;
}

// Route is mounted under the same fleetIntelligenceRoutes router as the watchlist
// endpoint, at "/v1/trip-logs/watchlist" — adjust the path below if you rename it
// to something less confusable with the actual fuel/risk watchlist.
export const useGetDriverBusTripLogsV1 = (params: IFleetIntelligenceParams, enabled: boolean = true) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ["driver-bus-trip-logs-v1", params],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<DriverBusTripLogsV1Response>(
                    "/api/transport/fleet-intelligence/v1/trip-logs/watchlist",
                    { params }
                );

                if (!data.ok) throw new Error(data.message || "Failed to fetch driver-bus trip logs");
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || "An error occurred";
                throw new Error(errorMessage);
            }
        },
        enabled: enabled && !!params.schoolId,
    });
};

export interface IFuelEfficiencyEntry {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    windowsFormed: number;
    kmplGps: number | null;
    kmplOdometer: number | null;
    gapPct: number | null;
    flagged: boolean;
}

export interface IFuelEfficiencyParams {
    schoolId: string;
    rangeType?: DateRangeType;
    startDate?: string;
    endDate?: string;
}

export interface IFuelEfficiencyResponse {
    ok: boolean;
    message?: string;
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
    deviationThresholdPct: number;
    data: IFuelEfficiencyEntry[];
}


export const useGetFuelEfficiency = (params: IFuelEfficiencyParams, enabled: boolean) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['fuelEfficiency', params],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<IFuelEfficiencyResponse>('/api/transport/fleet-intelligence/fuel-efficiency', {
                params,
            });

            if (!data.ok) throw new Error(data.message || 'Failed to fetch fuel efficiency');
            return data;
        },
        enabled: enabled && !!params.schoolId,
    });
};


export interface IBusTravelRankingRow {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    totalTrackedKm: number;
    totalOdometerKm: number;
    tripsLogged: number;
    tripsWithOdometer: number;
}

export interface IBusTravelRankingResponse {
    ok: boolean;
    message?: string;
    rangeType: string;
    startDate: string;
    endDate: string;
    totalBuses: number;
    data: IBusTravelRankingRow[];
}

export const useGetBusTravelRanking = (params: IFleetIntelligenceParams, enabled: boolean) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['busTravelRanking', params],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<IBusTravelRankingResponse>('/api/transport/fleet-intelligence/bus-travel-ranking', {
                params,
            });

            if (!data.ok) throw new Error(data.message || 'Failed to fetch bus travel ranking');
            return data;
        },
        enabled: enabled && !!params.schoolId,
    });
};