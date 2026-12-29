import {  useQuery } from '@tanstack/react-query';
import { Api } from '../../lib/api';
import { checkPermission } from '../../utils/utils';
import { useAuthData } from '../../hooks/useAuthData';

// --- Types ---
interface BaseResponse {
  ok: boolean;
  message?: string;
}

export interface MonthlyUsageData {
  schoolId: string;
  month: string;
  storage: { provider: string; uploads: number; downloads: number; storageBytes: number };
  ai: { provider: string; calls: number; promptTokens: number; completionTokens: number };
  compute: { provider: string; costShare: number };
  database: { provider: string; costShare: number; studentCount: number; studentRecordCount: number };
}

interface GetUsageResponse extends BaseResponse {
  data: MonthlyUsageData;
}


export interface LiveCostShareData {
  schoolId: string;
  schoolStudents?: number;
  totalStudents?: number;
  studentRecordCount?: number;
  costShare: number;
  costPerHourINR?: number;
  totalEc2Bill?: number;
  totalMongoBillINR?: number;
  isFreeTier?: boolean;
}

// interface GetLiveCostShareResponse extends BaseResponse {
//   data: LiveCostShareData;
// }

export interface MongoLiveCostShareData {
  schoolId: string;
  schoolStudents: number;
  totalStudents: number;
  studentRecordCount: number;
  costShare: number;
  totalMongoBillINR: number;
  isFreeTier: boolean;
}

interface GetMongoLiveCostShareResponse extends BaseResponse {
  data: MongoLiveCostShareData;
}

// export interface Ec2LiveCostShareData {
//   schoolId: string;
//   costPerHourINR: number;
//   totalEc2Bill: number;
//   totalSchools: number;
//   studentCount: number;
//   costShare: number;
// }

export interface Ec2LiveCostShareData {
  schoolId: string;
  instanceType: string;
  costPerHourUSD: number;
  costPerHourINR: number;
  totalEc2Bill: number;
  totalSchools: number;
  studentCount: number;
  costShare: number;
  availableInstanceTypes: string[];
}

interface GetEc2LiveCostShareResponse extends BaseResponse {
  data: Ec2LiveCostShareData;
}

// --- Hook 1: Get Usage For a School + Month ---
export const useGetMonthlyUsage = (schoolId: string | undefined, month: string | undefined) => {
  const { currentRole } = useAuthData();
  return useQuery({
    queryKey: ['monthlyUsage', schoolId, month],
    queryFn: async () => {
      try {
        checkPermission(currentRole, ["correspondent"]);

        const { data } = await Api.get<GetUsageResponse>(
          `/api/performace-measurement/monthly-usage/get?schoolId=${schoolId}&month=${month}`
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch monthly usage');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!schoolId && !!month,
    refetchOnWindowFocus: false,
  });
};


// interface OrgWideCostSummaryData {
//   month: string;
//   version: "free" | "paid";
//   usdToInr: number;
//   totalSchools: number;
//   totalStudents: number;
//   s3CostINR: number;
//   aiCostINR: number;
//   mongoCostINR: number;
//   ec2CostINR: number;
//   grandTotalINR: number;
//   breakdown: {
//     s3: { storageGB: number; uploads: number; downloads: number };
//     ai: { calls: number; promptTokens: number; completionTokens: number };
//   };
// }

interface OrgWideCostSummaryData {
  month: string;
  version: "free" | "paid";
  instanceType: string;
  usdToInr: number;
  totalSchools: number;
  totalStudents: number;
  s3CostINR: number;
  aiCostINR: number;
  mongoCostINR: number;
  ec2CostINR: number;
  grandTotalINR: number;
  breakdown: {
    s3: { storageGB: number; uploads: number; downloads: number };
    ai: { calls: number; promptTokens: number; completionTokens: number };
  };
  availableInstanceTypes: string[];
}

interface GetOrgWideCostSummaryResponse extends BaseResponse {
  data: OrgWideCostSummaryData;
}


// // --- Hook 2: Get Org-Wide Cost Summary (All Schools, For a Month) ---
// export const useGetOrgWideCostSummary = (month: string | undefined, version: "free" | "paid" = "free") => {
//   const { currentRole } = useAuthData();
//   return useQuery({
//     queryKey: ['orgWideCostSummary', month, version],
//     queryFn: async () => {
//       try {
//         checkPermission(currentRole, ["correspondent"]);

//         const { data } = await Api.get<GetOrgWideCostSummaryResponse>(
//           `/api/performace-measurement/monthly-usage/get-all-school?month=${month}&version=${version}`
//         );

//         if (data.ok) {
//           return data.data;
//         } else {
//           throw new Error(data.message || 'Failed to fetch org-wide cost summary');
//         }
//       } catch (error: any) {
//         const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
//         throw new Error(errorMessage);
//       }
//     },
//     enabled: !!month,
//     refetchOnWindowFocus: false,
//   });
// };


// --- Hook 2: Get Org-Wide Cost Summary (All Schools, For a Month) ---
export const useGetOrgWideCostSummary = (month: string | undefined, version: "free" | "paid" = "free", instanceType?: string) => {
  const { currentRole } = useAuthData();
  return useQuery({
    queryKey: ['orgWideCostSummary', month, version, instanceType],
    queryFn: async () => {
      try {
        checkPermission(currentRole, ["correspondent"]);

        const instanceTypeQuery = instanceType ? `&instanceType=${instanceType}` : '';
        const { data } = await Api.get<GetOrgWideCostSummaryResponse>(
          `/api/performace-measurement/monthly-usage/get-all-school?month=${month}&version=${version}${instanceTypeQuery}`
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch org-wide cost summary');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!month,
    refetchOnWindowFocus: false,
  });
};

// --- Hook 2: Get Live MongoDB Cost Share ---
export const useGetLiveMongoCostShare = (schoolId: string | undefined, version: "free" | "paid" = "free") => {
  const { currentRole } = useAuthData();
  return useQuery({
    queryKey: ['liveMongoCostShare', schoolId, version],
    queryFn: async () => {
      try {
        checkPermission(currentRole, ["correspondent"]);

        const { data } = await Api.get<GetMongoLiveCostShareResponse>(
          `/api/performace-measurement/monthly-usage/mongo-cost?schoolId=${schoolId}&version=${version}`
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch mongo cost share');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!schoolId,
    refetchOnWindowFocus: false,

  });
};

interface SchoolWiseCostItem {
  schoolId: string;
  schoolName: string;
  studentCount: number;
  s3CostINR: number;
  aiCostINR: number;
  mongoCostINR: number;
  ec2CostINR: number;
  totalCostINR: number;
}

// interface AllSchoolsCostSummaryData {
//   month: string;
//   version: "free" | "paid";
//   usdToInr: number;
//   totalSchools: number;
//   totalStudents: number;
//   schools: SchoolWiseCostItem[];
// }

interface AllSchoolsCostSummaryData {
  month: string;
  version: "free" | "paid";
  instanceType: string;
  usdToInr: number;
  totalSchools: number;
  totalStudents: number;
  schools: SchoolWiseCostItem[];
  availableInstanceTypes: string[];
}

interface GetAllSchoolsCostSummaryResponse extends BaseResponse {
  data: AllSchoolsCostSummaryData;
}

// // --- Hook 3: Get School-Wise Cost Summary (All Schools, For a Month) ---
// export const useGetAllSchoolsCostSummary = (month: string | undefined, version: "free" | "paid" = "free") => {
//   const { currentRole } = useAuthData();
//   return useQuery({
//     queryKey: ['allSchoolsCostSummary', month, version],
//     queryFn: async () => {
//       try {
//         checkPermission(currentRole, ["correspondent"]);

//         const { data } = await Api.get<GetAllSchoolsCostSummaryResponse>(
//           `/api/performace-measurement/monthly-usage/get-all-schools-cost?month=${month}&version=${version}`
//         );

//         if (data.ok) {
//           return data.data;
//         } else {
//           throw new Error(data.message || 'Failed to fetch school-wise cost summary');
//         }
//       } catch (error: any) {
//         const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
//         throw new Error(errorMessage);
//       }
//     },
//     enabled: !!month,
//     refetchOnWindowFocus: false,
//   });
// };

// --- Hook 3: Get School-Wise Cost Summary (All Schools, For a Month) ---
export const useGetAllSchoolsCostSummary = (month: string | undefined, version: "free" | "paid" = "free", instanceType?: string) => {
  const { currentRole } = useAuthData();
  return useQuery({
    queryKey: ['allSchoolsCostSummary', month, version, instanceType],
    queryFn: async () => {
      try {
        checkPermission(currentRole, ["correspondent"]);

        const instanceTypeQuery = instanceType ? `&instanceType=${instanceType}` : '';
        const { data } = await Api.get<GetAllSchoolsCostSummaryResponse>(
          `/api/performace-measurement/monthly-usage/get-all-schools-cost?month=${month}&version=${version}${instanceTypeQuery}`
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch school-wise cost summary');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!month,
    refetchOnWindowFocus: false,
  });
};

// // --- Hook 3: Get Live EC2 Cost Share ---
// export const useGetLiveEc2CostShare = (schoolId: string | undefined) => {
//   const { currentRole } = useAuthData();
//   return useQuery({
//     queryKey: ['liveEc2CostShare', schoolId],
//     queryFn: async () => {
//       try {
//         checkPermission(currentRole, ["correspondent"]);

//         const { data } = await Api.get<GetEc2LiveCostShareResponse>(
//           `/api/performace-measurement/monthly-usage/ec2-cost?schoolId=${schoolId}`
//         );

//         if (data.ok) {
//           return data.data;
//         } else {
//           throw new Error(data.message || 'Failed to fetch ec2 cost share');
//         }
//       } catch (error: any) {
//         const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
//         throw new Error(errorMessage);
//       }
//     },
//     enabled: !!schoolId,
//     refetchOnWindowFocus: false,

//   });
// };


// --- Hook 3: Get Live EC2 Cost Share ---
export const useGetLiveEc2CostShare = (schoolId: string | undefined, instanceType?: string) => {
  const { currentRole } = useAuthData();
  return useQuery({
    queryKey: ['liveEc2CostShare', schoolId, instanceType],
    queryFn: async () => {
      try {
        checkPermission(currentRole, ["correspondent"]);

        const instanceTypeQuery = instanceType ? `&instanceType=${instanceType}` : '';
        const { data } = await Api.get<GetEc2LiveCostShareResponse>(
          `/api/performace-measurement/monthly-usage/ec2-cost?schoolId=${schoolId}${instanceTypeQuery}`
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch ec2 cost share');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!schoolId,
    refetchOnWindowFocus: false,

  });
};


// export interface S3AndAiCostData {
//   schoolId: string;
//   month: string;
//   s3CostINR: number;
//   aiCostINR: number;
//   totalCostINR: number;
// }

export interface S3AndAiCostData {
  schoolId: string;
  month: string;
  s3CostINR: number;
  aiCostINR: number;
  totalCostINR: number;
  breakdown: {
    rates: {
      s3StoragePerGB: number;
      s3UploadPer1000: number;
      s3DownloadPer1000: number;
      geminiInputPer1M: number;
      geminiOutputPer1M: number;
    };
    usdToInr: number;
       s3: {
      storageGB: number;
      storageCostINR: number;
      uploads: number;
      uploadCostINR: number;
      downloads: number;
      downloadCostINR: number;
      totalCostINR: number;
    };
    ai: {
      calls: number;
      promptTokens: number;
      completionTokens: number;
      inputCostINR: number;
      outputCostINR: number;
      totalCostINR: number;
    };
  };
}

interface GetS3AndAiCostResponse extends BaseResponse {
  data: S3AndAiCostData;
}

export const useGetS3AndAiCost = (schoolId: string | undefined, month: string | undefined) => {
  const { currentRole } = useAuthData();
  return useQuery({
    queryKey: ['s3AndAiCost', schoolId, month],
    queryFn: async () => {
      try {
        checkPermission(currentRole, ["correspondent", "administrator"]);

        const { data } = await Api.get<GetS3AndAiCostResponse>(
          `/api/performace-measurement/monthly-usage/s3-ai-cost?schoolId=${schoolId}&month=${month}`
        );

        if (data.ok) {
          return data.data;
        } else {
          throw new Error(data.message || 'Failed to fetch S3/AI cost');
        }
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage);
      }
    },
    enabled: !!schoolId && !!month,
    refetchOnWindowFocus: false,
    retry:false

  });
};




