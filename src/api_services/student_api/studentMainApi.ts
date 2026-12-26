import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { useAuthData } from '../../hooks/useAuthData';
import { checkPermission } from '../../utils/utils';
import { Api } from '../../lib/api';

// ==========================================
// TYPES & INTERFACES
// ==========================================

export interface GetAllStudentsParams {
  schoolId?: string;
  classId?: string;
  sectionId?: string;
  page?: number;
  limit?: number;
  search?: string;
}

export interface UpdateStudentParams {
  id: string;
  formData: FormData;
}

export interface AssignRemoveStudentParams {
  parentId: string;
  studentId: string;
}

// Note: Replace `any` with your actual response interfaces (e.g., GetStudentsResponse)
type ApiResponse<T = any> = {
  ok: boolean;
  message?: string;
  data: T;
};

// ==========================================
// 1. GET ALL STUDENTS
// ==========================================
export const useGetAllStudents = (params: GetAllStudentsParams) => {
  const { currentRole } = useAuthData();

  // 1. Ensure we know the limit (defaulting to 10 if not provided)
  const limit = params.limit || 10;

  return useInfiniteQuery({
    queryKey: ['students', 'list', params],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      try {
        checkPermission(currentRole, [
          "correspondent", "administrator", "principal", "viceprincipal", "accountant", "teacher", "parent"
        ]);

        const { data } = await Api.get<ApiResponse>(`/api/student/getall`, {
          params: { ...params, page: pageParam, limit }
        });

        if (data.ok) {
          return data.data; // Returning JUST the array of students
        } else {
          throw new Error(data.message || 'Failed to fetch students');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    // 2. THE FIX: Check the length of the array to determine if there is a next page
    getNextPageParam: (lastPage: any, allPages: any) => {
      // If the last array returned is exactly the size of the limit, assume there is more data
      if (lastPage && lastPage.length === limit) {
        return allPages.length + 1; // Return the next page number
      }
      // If the array has fewer items than the limit (or is empty), we hit the end
      return undefined;
    },
    enabled: true,
  });
};

export const useGetAllStudentsV1 = (params: Omit<GetAllStudentsParams, "page" | "limit">) => {
  const { currentRole } = useAuthData();


  return useQuery({
    queryKey: ['students', "wihtout-pagination", params],
    queryFn: async () => {
      try {
        checkPermission(currentRole, [
          "correspondent", "administrator", "principal", "viceprincipal", "accountant", "teacher", "parent"
        ]);

        const { data } = await Api.get<ApiResponse>(`/api/student/v1/without-pagination/getall`, {
          params: params
        });

        if (data.ok) {
          return data.data; // Returning JUST the array of students
        } else {
          throw new Error(data.message || 'Failed to fetch students');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: true,
  });
};

// ==========================================
// 2. GET SINGLE STUDENT BY ID
// ==========================================
export const useGetStudentById = (id: string | undefined) => {
  const { currentRole } = useAuthData();

  return useQuery({
    queryKey: ['students', 'detail', id],
    queryFn: async () => {
      try {
        checkPermission(currentRole, [
          "correspondent", "administrator", "principal", "viceprincipal", "accountant", "teacher", "parent"
        ]);

        const { data } = await Api.get<ApiResponse>(`/api/student/get/${id}`);

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch student details');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!id,
  });
};

// ==========================================
// 3. CREATE STUDENT PROFILE
// ==========================================
export const useCreateStudent = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant","teacher", "principal"]);

        const { data } = await Api.post<ApiResponse>(`/api/student/create`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to create student');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students', 'list'] });
    },
  });
};

// ==========================================
// 4. UPDATE STUDENT PROFILE
// ==========================================
export const useUpdateStudent = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async ({ id, formData }: UpdateStudentParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant", "parent","teacher", "principal"]);

        const { data } = await Api.put<ApiResponse>(`/api/student/update/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to update student');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['students', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['students', 'detail', variables.id] });
    },
  });
};


// Define types for clean autocomplete
interface UploadFilesPayload {
  studentId: string;
  formData: FormData; // Must contain the 'files' array appended via frontend
}

export const useUploadStudentFiles = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async ({ studentId, formData }: UploadFilesPayload) => {
      try {
        // 1. Guard route at frontend layer
        checkPermission(currentRole, ["correspondent", "administrator", "accountant","teacher", "principal"]);

        // 2. Make the API request with multipart headers
        // Make sure your backend route includes the /:studentId param we added in the previous step!
        const { data } = await Api.post<ApiResponse>(
          `/api/student/v1/upload-files/${studentId}`, 
          formData, 
          {
            headers: { 'Content-Type': 'multipart/form-data' },
          }
        );

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to upload student files');
        }
      } catch (error: any) {
        const errorMessage = 
          error.response?.data?.message || 
          error.message || 
          'An unexpected error occurred during document upload';
        throw new Error(errorMessage);
      }
    },
    
    // 3. Keep cache crisp by invalidating relevant student views
    onSuccess: (_data, variables) => {
      // Invalidate the full student list
      // queryClient.invalidateQueries({ queryKey: ['students', 'list'] });
      
      // 🌟 Pro-tip: Also invalidate the single student cache profile if you have one,
      // so the new uploaded documents immediately pop up on their screen!
      // queryClient.invalidateQueries({ queryKey: ['student', variables.studentId] });
      queryClient.invalidateQueries({ queryKey: ['students', 'detail', variables.studentId] });

    },
  });
};


// ==========================================
// 5. DELETE STUDENT PROFILE
// ==========================================
export const useDeleteStudent = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation<ApiResponse, Error, string>({
    mutationFn: async (id: string) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "teacher", "principal"]);

        const { data } = await Api.delete<ApiResponse>(`/api/student/delete/${id}`);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to delete student');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students', 'list'] });
    },
  });
};


interface DeleteDocumentPayload {
  studentId: string;
  documentId: string;
}

// ==========================================
// 🌟 DELETE STUDENT DOCUMENT
// ==========================================
export const useDeleteStudentDocument = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async ({ studentId, documentId }: DeleteDocumentPayload) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant", "teacher", "principal"]);

        const { data } = await Api.delete<ApiResponse>(
            `/api/student/v1/delete-document/${studentId}/${documentId}`
        );

        if (data.ok) return data;
        throw new Error(data.message || 'Failed to delete document');
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'Error deleting document';
        throw new Error(errorMessage);
      }
    },
    onSuccess: (_, variables) => {
      // Invalidate both the list and the specific student to refresh the UI immediately
      queryClient.invalidateQueries({ queryKey: ['students', 'list'] });
      // queryClient.invalidateQueries({ queryKey: ['student', variables.studentId] });
      queryClient.invalidateQueries({ queryKey: ['students', 'detail', variables.studentId] });

    },
  });
};


// ==========================================
// 6. ASSIGN STUDENT TO PARENT
// ==========================================
export const useAssignStudentToParent = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: AssignRemoveStudentParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant"]);

        const { data } = await Api.put<ApiResponse>(`/api/student/assignstudent`, payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to assign student');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
  });
};

// ==========================================
// 7. REMOVE STUDENT FROM PARENT
// ==========================================
export const useRemoveStudentFromParent = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (payload: AssignRemoveStudentParams) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant"]);

        const { data } = await Api.put<ApiResponse>(`/api/student/removestudent`, payload);

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to remove student');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
  });
};


// ==========================================
// ASSIGN BUS TO STUDENT
// ==========================================
export const useAssignBus = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation<ApiResponse, Error, { studentId: string; busId: string }>({
    mutationFn: async ({ studentId, busId }) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant"]);

        const { data } = await Api.patch<ApiResponse>(`/api/student/v1/${studentId}/assign-bus`, { busId });

        if (data.ok) {
          return data;
        } else {
          throw new Error(data.message || 'Failed to assign bus');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students', 'list'] });
    },
  });
};

// ==========================================
// BULK ASSIGN BUS TO STUDENTS
// ==========================================
interface BulkAssignBusParams {
  studentIds: string[];
  busId: string;
}

interface BulkAssignBusResult {
  matched: number;
  modified: number;
}

export const useBulkAssignBusToStudents = () => {
  const queryClient = useQueryClient();
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async ({ studentIds, busId }: BulkAssignBusParams) => {
      checkPermission(currentRole, ["correspondent", "administrator",  "accountant"]);

      try {
        const { data } = await Api.patch<ApiResponse>(`/api/student/v1/assign-bus/bulk`, {
          studentIds,
          busId,
        });

        if (data.ok) {
          return data.data as BulkAssignBusResult;
        } else {
          throw new Error(data.message || "Failed to assign bus to students");
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      // Invalidate the paginated student list so counts/busId columns refresh
      queryClient.invalidateQueries({ queryKey: ["students", "list"] });
    },
  });
};


interface BusAssignedStudentsResult {
  busId: string;
  totalStudents: number;
  students: StudentRow[];
}

interface StudentRow {
  studentId: string;
  studentName: string;
  mobileNumber: string | null;
  alternateMobile: string | null;
  fatherName: string | null;
  motherName: string | null;
  className: string | null;
  sectionName: string | null;
}

export const useGetBusAssignedStudents = (busId: string, enabled: boolean) => {
  const { currentRole } = useAuthData();

  return useQuery({
    queryKey: ["students", "bus-assigned", busId],
    queryFn: async () => {
      checkPermission(currentRole, ["correspondent", "administrator", "accountant"]);

      try {
        const { data } = await Api.get<ApiResponse>(`/api/student/v1/get/bus-assigned-students/${busId}`);

        if (data.ok) {
          return data.data as BusAssignedStudentsResult;
        } else {
          throw new Error(data.message || "Failed to fetch bus-assigned students");
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage);
      }
    },
    enabled: !!busId && enabled,
  });
};

// ==========================================
// EXPORT STUDENTS (Student Master List)
// ==========================================
export const useExportStudents = () => {
  const { currentRole } = useAuthData();

  return useMutation({
    mutationFn: async (filters: Record<string, any>) => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator", "accountant"]);

        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== "") {
            params.append(key, String(value));
          }
        });

        const response = await Api.get(`/api/student/v1/export?${params.toString()}`, {
          responseType: "blob",
        });

        // Pull filename from Content-Disposition header, fallback if missing
        const disposition = response.headers["content-disposition"];
        const match = disposition?.match(/filename="?([^"]+)"?/);
        const fileName = match?.[1] || `students_${Date.now()}.xlsx`;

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
        // Blob error responses need to be read as text before you can parse them
        let errorMessage = "Failed to export students";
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

