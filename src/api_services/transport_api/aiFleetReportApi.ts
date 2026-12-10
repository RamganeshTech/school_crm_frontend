import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";
import type { DateRangeType } from "./fleetIntelligenceApi";


export interface IFleetReportHeadline {
    totalGpsKm: number;
    totalTrips: number;
    totalDriverEnteredKm: number | null;
    comparisonSampleTrips: number;
    discrepancyPct: number | null;
    routeAdherencePct: number | null;
    anomalies: { total: number; open: number; resolved: number; escalated: number };
}

export interface IFleetReportWatchlistEntry {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    driverNames: string;
    trips: number;
    kmplGps: number | null;
    kmplOdometer: number | null;
    gapPct: number | null;
    flagged: boolean;
    risk: number;
}

export interface IFleetReportFuelRow {
    busId: string;
    registrationNo: string | null;
    kmplActual: number | null;
    kmplBaseline: number | null;
    gapPct: number | null;
}

export interface IFleetReportLearnedRule {
    ruleId: string;
    description: string;
    hits: number;
    createdInRange: boolean;
}

export interface IFleetReportSections {
    headline: string;
    attention: string;
    fuelNarrative: string;
    attendance: string;
    serviceFuel: string;
    learned: string;
    recommendations: string[];
}

export interface IFleetReport {
    _id: string;
    schoolId: string;
    rangeType: DateRangeType;
    startDate: string;
    endDate: string;
    generatedAt: string;
    generatedBy: "manual" | "scheduled";
    requestedBy?: string;
    sources: { trips: number; fuelLogs: number; gpsPings: number; openQuestions: number };
    headline: IFleetReportHeadline;
    watchlistTop: IFleetReportWatchlistEntry[];
    fuelTable: IFleetReportFuelRow[];
    learnedRules: IFleetReportLearnedRule[];
    narrative: IFleetReportSections;
    aiGenerated: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface IGenerateFleetReportParams {
    rangeType?: DateRangeType;
    startDate?: string;
    endDate?: string;
}

export interface IFleetReportFilters {
    rangeType?: DateRangeType;
}

interface BaseResponse<T> {
    ok: boolean;
    message?: string;
    data?: T;
}


// ---------- GENERATE ----------

export const useGenerateFleetReport = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async (params: IGenerateFleetReportParams) => {
            try {
                checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

                const { data } = await Api.post<BaseResponse<IFleetReport>>(
                    '/api/transport/ai-fleet-reports/generate',
                    {},
                    { params }
                );

                if (!data.ok) throw new Error(data.message || 'Failed to generate fleet report');
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['fleetReports'] });
            queryClient.invalidateQueries({ queryKey: ['fleetReports', 'latest'] });
        },
    });
};

// ---------- READ ----------

export const useGetAllFleetReports = (filters?: IFleetReportFilters) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['fleetReports', filters],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<BaseResponse<IFleetReport[]>>('/api/transport/ai-fleet-reports', {
                params: filters,
            });

            if (!data.ok) throw new Error(data.message || 'Failed to fetch fleet reports');
            return data.data;
        },
    });
};

export const useGetFleetReportById = (reportId: string) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['fleetReports', reportId],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<BaseResponse<IFleetReport>>(`/api/transport/ai-fleet-reports/${reportId}`);

            if (!data.ok) throw new Error(data.message || 'Failed to fetch fleet report');
            return data.data;
        },
        enabled: !!reportId,
    });
};

export const useGetLatestFleetReport = (filters?: IFleetReportFilters) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['fleetReports', 'latest', filters],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<BaseResponse<IFleetReport>>('/api/transport/ai-fleet-reports/latest', {
                params: filters,
            });

            if (!data.ok) throw new Error(data.message || 'Failed to fetch latest fleet report');
            return data.data;
        },
        retry: false,

    });
};