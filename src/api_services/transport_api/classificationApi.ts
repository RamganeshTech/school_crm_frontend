import { useMutation, useQuery } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { queryClient } from "../../lib/queryClient";

export type ClassificationSeverity = "low" | "medium" | "high";
export type ClassificationStatus = "open" | "resolved" | "escalated" | "voided";
export type ClassificationRole = "correspondent" | "principal" | "viceprincipal" | "administrator";
export type ClassificationRefModel =
    | "DailyTripLogModel"
    | "FuelLogModel"
    | "AssignmentModel"
    | "GateCheckModel";

export interface IEvidenceSignal {
    label: string;
    weight: number;
    score: number;
    detail: string;
}

export interface IQuestionOption {
    _id: string;
    text: string;
}

export interface IPerTripAnswer {
    tripId: string;
    assignedDriverId: string;
}

export interface ISelectedOption {
    _id: string;
    text: string;
}

export interface IClassificationAnswer {
    selectedOption?: ISelectedOption;
    note?: string;
    answeredBy?: string;
    answeredByRole?: ClassificationRole;
    answeredAt?: string;
    perTrip?: IPerTripAnswer[];
    rememberAsRule?: boolean;
}

export interface IClassificationQuestion {
    _id: string;
    schoolId: string;
    category?: string;
    severity?: ClassificationSeverity;
    routedRole?: ClassificationRole[];
    refModel?: ClassificationRefModel;
    refId?: string;
    secondaryRefIds?: string[];
    title: string;
    evidence?: IEvidenceSignal[];
    options?: IQuestionOption[];
    perTripBreakdown?: boolean;
    misuseScore?: number;
    status?: ClassificationStatus;
    answer?: IClassificationAnswer;
    escalatedAt?: string;
    ruleId?: string;
    generatedBy?: "system" | "ai";
    createdAt: string;
    updatedAt: string;
}

// Helper filter type for listing classifications
export interface IClassificationFilters {
    status?: ClassificationStatus;
    severity?: ClassificationSeverity;
    category?: string;
    refModel?: ClassificationRefModel;
}

export interface IAnswerClassificationPayload {
    selectedOptionId: string;
    note?: string;
    rememberAsRule?: boolean;
    perTrip?: IPerTripAnswer[];
}

interface BaseResponse<T> {
    ok: boolean;
    message?: string;
    data?: T;
    rule?: any;
}

// ---------- READ ----------

export const useGetAllClassifications = (filters?: IClassificationFilters) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['classifications', filters],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<BaseResponse<IClassificationQuestion[]>>('/api/transport/classification', {
                params: filters,
            });

            if (!data.ok) throw new Error(data.message || 'Failed to fetch classifications');
            return data.data;
        },
    });
};

export const useGetClassificationById = (classificationId: string) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['classifications', classificationId],
        queryFn: async () => {

            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);


            const { data } = await Api.get<BaseResponse<IClassificationQuestion>>(`/api/transport/classification/${classificationId}`);

            if (!data.ok) throw new Error(data.message || 'Failed to fetch classification');
            return data.data;
        },
        enabled: !!classificationId,
    });
};

// ---------- ANSWER ----------

export const useAnswerClassification = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async ({ classificationId, payload }: { classificationId: string; payload: IAnswerClassificationPayload }) => {
            try {
                checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

                const { data } = await Api.patch<BaseResponse<IClassificationQuestion>>(
                    `/api/transport/classification/${classificationId}/answer`,
                    payload
                );

                if (!data.ok) throw new Error(data.message || 'Failed to answer classification');
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['classifications'] });
            queryClient.invalidateQueries({ queryKey: ['classifications', variables.classificationId] });
        },
    });
};

// ---------- DELETE ----------

export const useDeleteClassification = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async (classificationId: string) => {
            try {
                checkPermission(currentRole, ["administrator", "correspondent"]);

                const { data } = await Api.delete<BaseResponse<IClassificationQuestion>>(`/api/transport/classification/${classificationId}`);

                if (!data.ok) throw new Error(data.message || 'Failed to delete classification');
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['classifications'] });
        },
    });
};