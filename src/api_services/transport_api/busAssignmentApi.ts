import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";

export type AssignmentType = "self_switch" | "substitute";
export type AssignmentStatus = "active" | "reverted" | "expired";

export interface IBusAssignment {
    _id: string;
    schoolId: string;
    busId: string | { _id: string; busNumber: string; registrationNo: string };
    userId: string | { _id: string; userName: string; phoneNo?: string };
    type: AssignmentType;
    reason?: string | null;
    createdBy: string | { _id: string; userName: string };
    validFrom: string;
    validTo: string;
    revertAt?: string | null;
    status: AssignmentStatus;
    createdAt: string;
    updatedAt: string;
}

export interface ICreateSubstitutePayload {
    busId: string;
    userId: string;
    reason?: string;
    validFrom: string;
    validTo: string;
}

export interface IUpdateSubstitutePayload {
    userId?: string;
    reason?: string;
    validFrom?: string;
    validTo?: string;
    status?: AssignmentStatus;
}

export interface ITodaysAssignmentRow {
    busId: string;
    busNumber: string | null;
    registrationNo: string | null;
    userId: string | null;
    driverName: string | null;
    driverPhone: string | null;
    assignmentType: AssignmentType | "default" | "unassigned";
    assignmentId: string | null;
    validTo: string | null;
}


interface BaseResponse<T> {
    ok: boolean;    // or 'ok'
    message?: string;
    data?: T;             // This is where your IDriver goes
}


// ---------- CREATE ----------

export const useCreateSubstitute = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async (payload: ICreateSubstitutePayload) => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.post<BaseResponse<IBusAssignment>>(
                    `/api/transport/bus-assignment/assignments/substitute`,
                    payload
                );

                if (!data.ok) throw new Error(data.message || 'Failed to create substitute assignment');
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['busAssignments'] });
            queryClient.invalidateQueries({ queryKey: ['busAssignments', 'today'] });
            queryClient.invalidateQueries({ queryKey: ['busAssignments', 'kpis'] });
        },
    });
};

// ---------- GET ALL ----------

export const useGetAllSubstitutes = (filters?: { busId?: string; status?: AssignmentStatus }) => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['busAssignments', 'substitute', filters],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<BaseResponse<IBusAssignment[]>>(
                    `/api/transport/bus-assignment/assignments/substitute`,
                    { params: filters }
                );

                if (!data.ok) throw new Error(data.message || 'Failed to fetch substitute assignments');
                return data.data as IBusAssignment[];
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
    });
};

// ---------- GET BY ID ----------

export const useGetSubstituteById = (id?: string) => {
    return useQuery({
        queryKey: ['busAssignments', 'substitute', id],
        queryFn: async () => {
            try {
                const { data } = await Api.get<BaseResponse<IBusAssignment>>(
                    `/api/transport/bus-assignment/assignments/substitute/${id}`
                );

                if (!data.ok) throw new Error(data.message || 'Failed to fetch substitute assignment');
                return data.data as IBusAssignment;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
        enabled: !!id,
    });
};

// ---------- UPDATE ----------

export const useUpdateSubstitute = () => {
    const { currentRole } = useAuthData();

    return useMutation({
        mutationFn: async ({ id, payload }: { id: string; payload: IUpdateSubstitutePayload }) => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.put<BaseResponse<IBusAssignment>>(
                    `/api/transport/bus-assignment/assignments/substitute/${id}`,
                    payload
                );

                if (!data.ok) throw new Error(data.message || 'Failed to update substitute assignment');
                return data;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['busAssignments'] });
            queryClient.invalidateQueries({ queryKey: ['busAssignments', 'substitute', variables.id] });
            queryClient.invalidateQueries({ queryKey: ['busAssignments', 'today'] });
            queryClient.invalidateQueries({ queryKey: ['busAssignments', 'kpis'] });
        },
    });
};

// ---------- TODAY'S ASSIGNMENTS ----------

export const useGetTodaysAssignments = () => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['busAssignments', 'today'],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<BaseResponse<ITodaysAssignmentRow[]>>(
                    `/api/transport/bus-assignment/assignments/today`
                );

                if (!data.ok) throw new Error(data.message || "Failed to fetch today's assignments");
                return data.data as ITodaysAssignmentRow[];
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
    });
};


export interface IAssignmentKpis {
    selfSwitchesToday: number;
    substitutionsToday: number;
}


export const useGetAssignmentKpis = () => {
    const { currentRole } = useAuthData();

    return useQuery({
        queryKey: ['busAssignments', 'kpis'],
        queryFn: async () => {
            try {
                checkPermission(currentRole, ["correspondent", "administrator", "principal", "viceprincipal"]);

                const { data } = await Api.get<BaseResponse<IAssignmentKpis>>(
                    `/api/transport/bus-assignment/assignments/kpis`
                );

                if (!data.ok) throw new Error(data.message || 'Failed to fetch assignment KPIs');
                return data.data as IAssignmentKpis;
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
                throw new Error(errorMessage);
            }
        },
    });
};