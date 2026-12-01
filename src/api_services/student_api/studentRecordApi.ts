import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';

import { useAuthData } from '../../hooks/useAuthData';
import { checkPermission } from '../../utils/utils';
import { Api } from '../../lib/api';
import type { UserRole } from '../../features/slices/authSlice';

// ==========================================
// TYPES & INTERFACES
// ==========================================

export interface GetAllStudentRecordsParams {
  schoolId?: string;
  page?: number;
  limit?: number;
  search?: string;
  academicYear?: string;
  classId?: string;
  sectionId?: string;
  feeStatus?: string;
  newOld?: string;
  phone?:string;
  isActive?: boolean;
  isBusApplicable?: boolean;
  isFullyPaid?: boolean;
  hasConcession?: boolean;
  hasBusPoint?: boolean;
}

export interface AssignStudentParams {
  schoolId: string;
  studentId: string;
  classId: string;
  sectionId: string;
  studentName: string;
  newOld: string;
  rollNumber?: string;
  className?: string;
  sectionName?: string;
  isBusApplicable?: boolean;
  academicYear?: string;
}

export interface RemoveStudentParams {
  schoolId: string;
  studentId: string;
  academicYear?: string;
}

export interface UpdateConcessionParams {
  schoolId: string;
  studentRecordId: string;
  concessionType: string;
  concessionValue: number | string;
  academicYear: string
}

export interface VerifyConcessionParams {
  studentId: string;
  academicYear: string;
}

export interface ToggleStatusParams {
  studentId: string;
  isActive: boolean;
  academicYear: string; // 🌟 Added academicYear parameter
}

export interface RevertReceiptParams {
  receiptId: string;
  status: string;
  remarks: string;
  penaltyAmount?: number;
}

// Note: Replace `any` with your actual exact response interfaces
type ApiResponse<T = any> = {
  ok: boolean;
  message?: string;
  data: T;
};

// ==========================================
// 1. GET ALL STUDENT RECORDS
// ==========================================

export const useGetAllStudentRecords = (params: GetAllStudentRecordsParams) => {
  const { currentRole } = useAuthData();

  return useInfiniteQuery({
    queryKey: ['studentRecords', 'list', params],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      try {
        checkPermission(currentRole, [
          "correspondent", "accountant", "principal", "administrator", "viceprincipal", "teacher", "parent"
        ]);

        const { data } = await Api.get<any>('/api/studentrecord/getall', {
          params: { ...params, page: pageParam, limit: params.limit || 10 }
        });

        if (data.ok) {
          // Return the full object so we have access to data.data AND data.pagination
          return data;
        } else {
          throw new Error(data.message || 'Failed to fetch student records');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    getNextPageParam: (lastPage) => {
      // Use your backend's explicit pagination object!
      const { page, totalPages } = lastPage.pagination;
      if (page < totalPages) {
        return page + 1;
      }
      return undefined; // No more pages
    },
    enabled: true,
  });
};



export const useGetAllStudentRecordsV1 = (params: GetAllStudentRecordsParams) => {
  const { currentRole } = useAuthData();

  return useInfiniteQuery({
    queryKey: ['studentRecords', 'list', params],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      try {
        checkPermission(currentRole, [
          "correspondent", "accountant", "principal", "administrator", "viceprincipal", "teacher", "parent"
        ]);

        const { data } = await Api.get<any>('/api/studentrecord/v1/getall', {
          params: { ...params, page: pageParam, limit: params.limit || 10 }
        });

        if (data.ok) {
          // Return the full object so we have access to data.data AND data.pagination
          return data;
        } else {
          throw new Error(data.message || 'Failed to fetch student records');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    getNextPageParam: (lastPage) => {
      // Use your backend's explicit pagination object!
      const { page, totalPages } = lastPage.pagination;
      if (page < totalPages) {
        return page + 1;
      }
      return undefined; // No more pages
    },
    enabled: true,
  });
};

// ==========================================
// 2. GET SINGLE RECORD BY ID
// ==========================================
// export const useGetStudentRecordById = (schoolId: string | undefined, studentId: string | undefined) => {
//   const { currentRole } = useAuthData();

//   return useQuery({
//     queryKey: ['studentRecords', 'detail', schoolId, studentId],
//     queryFn: async () => {
//       try {
//         checkPermission(currentRole, [
//           "administrator", "correspondent", "principal", "viceprincipal", "accountant", "teacher", "parent"
//         ]);

//         const { data } = await Api.get<ApiResponse>(`/api/studentrecord/getrecord/${schoolId}/${studentId}`);

//         if (data.ok) {
//           return data.data;
//         } else {
//           throw new Error(data.message || 'Failed to fetch student record details');
//         }
//       } catch (error: any) {
//         const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
//         throw new Error(errorMessage);
//       }
//     },
//     enabled: !!schoolId && !!studentId,
//   });
// };



export const getStudentRecordByIdV1 = async ({currentRole, schoolId, studentId, academicYear}: {currentRole:UserRole,  schoolId:string, studentId:string, academicYear?:string})=>{
  try {
        checkPermission(currentRole, [
          "administrator", "correspondent", "principal", "viceprincipal", "accountant", "teacher", "parent"
        ]);

        // Build URL. Append query parameter if academicYear has a valid string value
        let url = `/api/studentrecord/v1/getrecord/${schoolId}/${studentId}`;
        if (academicYear) {
          url += `?academicYear=${encodeURIComponent(academicYear)}`;
        }

        const { data } = await Api.get<ApiResponse>(url);

        // const { data } = await Api.get<ApiResponse>(`/api/studentrecord/v1/getrecord/${schoolId}/${studentId}`);

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch student record details');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
}
export const useGetStudentRecordByIdV1 = (schoolId: string, studentId: string, academicYear?: string) => {
  const { currentRole } = useAuthData();

  
  return useQuery({
    queryKey: ['studentRecords', 'detail', schoolId, studentId, academicYear],
    queryFn: async () => {
      return await getStudentRecordByIdV1({currentRole, schoolId, studentId, academicYear})
    },
    enabled: !!schoolId && !!studentId,
  });
};

// ==========================================
// 3. APPLY CONCESSION (Requires FormData for upload.single)
// ==========================================
export const useApplyConcession = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "principal", "administrator"]);

        const { data } = await Api.post<ApiResponse>('/api/studentrecord/applyconcession', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to apply concession');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};



// ==========================================
// 3. APPLY CONCESSION (Requires FormData for upload.single)
// ==========================================
export const useApplyConcessionv1 = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "principal", "administrator"]);

        const { data } = await Api.post<ApiResponse>('/api/studentrecord/v1/applyconcession', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to apply concession');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};


// ==========================================
// 4. UPDATE CONCESSION DETAILS (JSON)
// ==========================================
export const useUpdateConcessionDetails = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: UpdateConcessionParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "principal", "administrator"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/updatevalue', payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to update concession details');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};


// ==========================================
// 4. UPDATE CONCESSION DETAILS (JSON)
// ==========================================
export const useUpdateConcessionDetailsv1 = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: UpdateConcessionParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "principal", "administrator"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/v1/updatevalue', payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to update concession details');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};

// ==========================================
// 5. UPLOAD CONCESSION PROOF (Requires FormData for upload.single)
// ==========================================
export const useUploadConcessionProof = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "principal", "administrator"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/update/proof', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to upload concession proof');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};

export const useVerifyConcession = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async ({ studentId, academicYear }: VerifyConcessionParams) => {
      try {
        checkPermission(currentRole, [
            "correspondent", "principal", "administrator", "viceprincipal"
        ]);

        // 🌟 PASS academicYear as a query parameter
        const { data } = await Api.patch<ApiResponse>(
            `/api/studentrecord/v1/verify-concession/${studentId}?academicYear=${academicYear}`
        );

        if (data.ok) return data;
        throw new Error(data.message || 'Failed to approve concession');
      } catch (error: any) {
        throw new Error(error.response?.data?.message || error.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};

// ==========================================
// 6. COLLECT FEE (Requires FormData for upload.array)
// ==========================================
export const useCollectFee = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "administrator"]);

        const { data } = await Api.post<ApiResponse>('/api/studentrecord/collectfee', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to collect fee');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
      // You may also want to invalidate receipt queries if you have them
    },
  });
};



// ==========================================
// 6. COLLECT FEE (Requires FormData for upload.array)
// ==========================================
export const useCollectFeev1 = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "administrator"]);

        const { data } = await Api.post<ApiResponse>('/api/studentrecord/v1/collectfee', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to collect fee');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
      // You may also want to invalidate receipt queries if you have them
    },
  });
};

// ==========================================
// 7. REVERT RECEIPT TRANSACTION
// ==========================================
export const useRevertFeeTransaction = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: RevertReceiptParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "principal", "administrator"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/revertreceipt', payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to revert fee transaction');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};



// ==========================================
// 7. REVERT RECEIPT TRANSACTION
// ==========================================
export const useRevertFeeTransactionv1 = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: RevertReceiptParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "accountant", "principal", "administrator"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/v1/revertreceipt', payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to revert fee transaction');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};


// ==========================================
// 8. ASSIGN STUDENT TO CLASS
// ==========================================
export const useAssignStudentToClass = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: AssignStudentParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/assign', payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to assign student to class');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};



// ==========================================
// 8. ASSIGN STUDENT TO CLASS
// ==========================================
export const useAssignStudentToClassV1 = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: AssignStudentParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "teacher", "accountant"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/v1/assign', payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to assign student to class');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};

// ==========================================
// 9. REMOVE STUDENT FROM CLASS
// ==========================================
export const useRemoveStudentFromClassV1 = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: RemoveStudentParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant"]);

        const { data } = await Api.put<ApiResponse>('/api/studentrecord/v1/remove', payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to remove student from class');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};

// ==========================================
// 10. TOGGLE STUDENT RECORD STATUS
// ==========================================
export const useToggleStudentRecordStatus = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async ({ studentId, isActive, academicYear }: ToggleStatusParams) => {
      try {
        // Note: backend lists "administrator" twice in multiRoleAuth.
        checkPermission(currentRole, ["administrator", "correspondent", "accountant"]);

        const { data } = await Api.patch<ApiResponse>(`/api/studentrecord/v1/togglestatus/${studentId}`, { isActive, academicYear });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to toggle student record status');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};


// ==========================================
// 10. TOGGLE STUDENT RECORD STATUS
// ==========================================
export const useUpdateStudentRecordNewOldType = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async ({ studentId, newOld, academicYear, schoolId }: {studentId:string, newOld:string, academicYear:string, schoolId:string}) => {
      try {
        // Note: backend lists "administrator" twice in multiRoleAuth.
        checkPermission(currentRole, ["administrator", "correspondent", "accountant"]);

        const { data } = await Api.patch<ApiResponse>(`/api/studentrecord/v1/update-student-type/${studentId}/${schoolId}`, { newOld, academicYear });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to update student record');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords'] });
    },
  });
};

// ==========================================
// 11. DELETE STUDENT RECORD
// ==========================================
export const useDeleteStudentRecord = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (id: string) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator"]);

        const { data } = await Api.delete<ApiResponse>(`/api/studentrecord/deleterecord/${id}`);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to delete student record');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentRecords', 'list'] });
    },
  });
};





// ==========================================
// EXPORT STUDENT RECORDS (Academic Year Records)
// ==========================================
export const useExportStudentRecords = () => {
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (filters: Record<string, any>) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant", "principal", "viceprincipal"]);

        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== "") {
            params.append(key, String(value));
          }
        });

        const response = await Api.get(`/api/studentrecord/v1/export?${params.toString()}`, {
          responseType: "blob",
        });

        const disposition = response.headers["content-disposition"];
        const match = disposition?.match(/filename="?([^"]+)"?/);
        const fileName = match?.[1] || `student_records_${Date.now()}.xlsx`;

        const blob = new Blob([response.data], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        return { ok: true, fileName };
      } catch (error: any) {
        let errorMessage = "Failed to export student records";
        if (error.response?.data instanceof Blob) {
          try {
            const text = await error.response.data.text();
            const parsed = JSON.parse(text);
            errorMessage = parsed.message || errorMessage;
          } catch {
            // fall through to default message
          }
        } else {
          errorMessage = error.response?.data?.message || error.message || errorMessage;
        }
        throw new Error(errorMessage);
      }
    },
  });
};


interface ActivateCodeParams {
    code: string;
    studentId: string; // Used strictly for query invalidation/refresh
}

export const useActivateUnlockCode = () => {
    const { currentRole } = useAuthData();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: ActivateCodeParams) => {
            try {
                // Ensure the user has permission to activate codes
                checkPermission(currentRole, ["correspondent", "administrator", "accountant", "principal", "viceprincipal", "parent"]);

                const { data } = await Api.post(`/api/studentrecord/v1/activate-modules`, {
                    code: payload.code,
                    studentId: payload.studentId
                });

                if (data.ok) {
                    return data;
                } else {
                    throw new Error(data.message || 'Failed to activate code.');
                }
            } catch (error: any) {
                const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
                throw new Error(errorMessage);
            }
        },
        onSuccess: (_, _variables) => {
            // Instantly refresh the specific student's record to show the newly unlocked modules
            queryClient.invalidateQueries({ queryKey: ["studentRecords", 'detail'] });
        },
    });
};





export interface SyncUnlockedModulesParams {
  schoolId: string;
  _id: string;
  academicYear: string;
}


export const useSyncUnlockedModulesOnline = () => {
  const { currentRole } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SyncUnlockedModulesParams) => {
      try {
        // Enforce the same roles configured in multiRoleAuth
        checkPermission(currentRole, [
          "correspondent",
          "administrator",
          "accountant",
          "principal",
          "viceprincipal",
        ]);

        const { data } = await Api.put(
          `/api/studentrecord/v1/activate-modules/online`,
          {
            schoolId: payload.schoolId,
            recordId: payload._id,
            academicYear: payload.academicYear,
          }
        );

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || "Failed to sync unlocked modules.");
        }
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message ||
          error.message ||
          "An unexpected error occurred while syncing modules.";
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      // Invalidate both the generic detail query and specific student record if indexed by studentId
      queryClient.invalidateQueries({ queryKey: ["studentRecords", "detail"] });
      // queryClient.invalidateQueries({
      //   queryKey: ["studentRecords", "detail"],
      // });
    },
  });
};


export interface ManualActivateModulesParams {
  studentId: string;
  academicYear: string;
  modules: string[];
}

export const useManualActivateModulesOnline = () => {
  const { currentRole } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ManualActivateModulesParams) => {
      try {
        // Enforce the same roles configured in multiRoleAuth
        checkPermission(currentRole, [
          "correspondent",
          "administrator",
          "accountant",
          "principal",
          "viceprincipal",
        ]);

        const { data } = await Api.put(
          `/api/studentrecord/v1/manual/activate-modules/online`,
          {
            studentId: payload.studentId,
            academicYear: payload.academicYear,
            modules: payload.modules,
          }
        );

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || "Failed to manually activate modules.");
        }
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message ||
          error.message ||
          "An unexpected error occurred while activating modules.";
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["studentRecords", "detail"] });
    },
  });
};