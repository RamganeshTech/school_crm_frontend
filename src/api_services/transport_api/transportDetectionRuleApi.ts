import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";

export interface IDetectionRuleMatch {
    category?: string;
    busId?: string;
    routeId?: string;
    dayOfWeek?: number[];
    geofenceId?: string;
    pattern?: Record<string, unknown>;
}

export interface IDetectionRule {
    _id: string;
    schoolId: string;
    description: string;
    match?: IDetectionRuleMatch;
    outcome?: string;
    createdFromQuestionId?: { _id: string; title: string } | string;
    createdBy?: { _id: string; userName: string } | string;
    configVersionAtCreation?: number;
    hits: number;
    active: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface IDetectionRuleFilters {
    active?: boolean;
    category?: string;
    busId?: string;
}

interface BaseResponse<T> {
    ok: boolean;
    message?: string;
    data?: T;
}


// ---------- READ ----------

export const useGetAllDetectionRules = (filters?: IDetectionRuleFilters) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['detectionRules', filters],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<BaseResponse<IDetectionRule[]>>('/api/transport/transport-detection-rule/rules', {
                params: filters,
            });

            if (!data.ok) throw new Error(data.message || 'Failed to fetch detection rules');
            return data.data;
        },
    });
};

export const useGetDetectionRuleById = (ruleId: string) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['detectionRules', ruleId],
        queryFn: async () => {
            checkPermission(currentRole, ["administrator", "correspondent", "principal", "viceprincipal"]);

            const { data } = await Api.get<BaseResponse<IDetectionRule>>(`/api/transport/transport-detection-rule/rules/${ruleId}`);

            if (!data.ok) throw new Error(data.message || 'Failed to fetch detection rule');
            return data.data;
        },
        enabled: !!ruleId,
    });
};

// ---------- DELETE ----------

export const useDeleteDetectionRule = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async (ruleId: string) => {
            try {
                checkPermission(currentRole, ["administrator", "correspondent"]);

                const { data } = await Api.delete<BaseResponse<IDetectionRule>>(`/api/transport/transport-detection-rule/rules/${ruleId}`);

                if (!data.ok) throw new Error(data.message || 'Failed to delete detection rule');
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['detectionRules'] });
        },
    });
};