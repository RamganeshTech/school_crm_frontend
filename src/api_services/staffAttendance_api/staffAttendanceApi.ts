// ==========================================
// TYPES & INTERFACES
// ==========================================

import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData";
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import { queryClient } from "../../lib/queryClient";

export interface StaffAttendanceRecord {
  userId: string;
  userName?: string;
  status: "present" | "absent" | "late" | "half-day" | "";
  markedAt: string;
  remark?: string | null;
}

export interface StaffAttendanceDoc {
  _id: string;
  schoolId: string;
  academicYear?: string;
  date: string;
  records: StaffAttendanceRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface GetMyAttendanceForDateParams {
  schoolId?: string;
  date?: string; // YYYY-MM-DD
}

export interface GetMyMonthlyAttendanceParams {
  schoolId?: string;
  year?: number;
  month?: number; // 1-12
}

export interface MarkMyAttendanceParams {
  schoolId: string;
  date: string;
  status: "present" | "absent" | "late" | "half-day";
  remark?: string | null;
  academicYear?: string;
}

export interface GetAllStaffMonthlyAttendanceParams {
  schoolId?: string;
  year?: number;
  month?: number;
}

type ApiResponse<T = any> = {
  ok: boolean;
  message?: string;
  data: T;
};

// ==========================================
// 1. GET MY ATTENDANCE FOR A PARTICULAR DATE
// ==========================================
export const useGetMyAttendanceForDate = (params: GetMyAttendanceForDateParams) => {
  const { currentRole } = useAuthData();

  return useQuery({
    queryKey: ['staffAttendance', 'me', 'date', params],
    queryFn: async () => {
      try {
        checkPermission(currentRole, [
          "correspondent", "teacher", "principal", "viceprincipal",
          "administrator", "parent", "accountant", "driver"
        ]);

        const { data } = await Api.get<ApiResponse<StaffAttendanceRecord | null>>(
          '/api/staff-attendance/me/date',
          { params }
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch attendance for date');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!params.schoolId && !!params.date,
  });
};

// ==========================================
// 2. GET MY MONTHLY ATTENDANCE
// ==========================================
export const useGetMyMonthlyAttendance = (params: GetMyMonthlyAttendanceParams) => {
  const { currentRole } = useAuthData();

  return useQuery({
    queryKey: ['staffAttendance', 'me', 'month', params],
    queryFn: async () => {
      try {
        checkPermission(currentRole, [
          "correspondent", "teacher", "principal", "viceprincipal",
          "administrator", "parent", "accountant", "driver"
        ]);

        const { data } = await Api.get<ApiResponse<{ date: string; status: string; markedAt: string | null }[]>>(
          '/api/staff-attendance/me/month',
          { params }
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch monthly attendance');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!params.schoolId && !!params.year && !!params.month,
  });
};

// ==========================================
// 3. MARK / UPDATE MY OWN ATTENDANCE
// ==========================================
export const useMarkMyAttendance = () => {
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (params: MarkMyAttendanceParams) => {
      try {
        checkPermission(currentRole, [
          "correspondent", "teacher", "principal", "viceprincipal",
          "administrator", "parent", "accountant", "driver"
        ]);

        const { data } = await Api.post<ApiResponse<StaffAttendanceDoc>>(
          '/api/staff-attendance/me/mark',
          params
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to mark attendance');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staffAttendance', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['staffAttendance', 'overview'] });
    },
  });
};

// ==========================================
// 4. GET ALL STAFF ATTENDANCE FOR A MONTH (Overview)
// ==========================================
export const useGetAllStaffMonthlyAttendance = (params: GetAllStaffMonthlyAttendanceParams) => {
  const { currentRole } = useAuthData();

  return useQuery({
    queryKey: ['staffAttendance', 'overview', 'month', params],
    queryFn: async () => {
      try {
        checkPermission(currentRole, [
          "administrator", "correspondent", "principal", "viceprincipal"
        ]);

        const { data } = await Api.get<ApiResponse<StaffAttendanceDoc[]>>(
          '/api/staff-attendance/overview/month',
          { params }
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch staff overview');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!params.schoolId && !!params.year && !!params.month,
  });
};