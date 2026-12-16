// import { useState } from 'react';
// import { useAuthData } from '../../hooks/useAuthData';
// import { useGetAllSchools } from '../../api_services/schoolConfig_api/schoolapi';
// import { useGetLiveEc2CostShare, useGetLiveMongoCostShare, useGetMonthlyUsage, useGetS3AndAiCost } from '../../api_services/monthlyUsage_api/monthlyUsageApi';
// import { SearchSelect } from '../../shared/ui/SearchSelect';

// const getCurrentMonth = () => new Date().toISOString().slice(0, 7); // "2026-12"

// const MonthlyUsage = () => {
//     const { schoolId: defaultSchoolId } = useAuthData();

//     const [selectedSchoolId, setSelectedSchoolId] = useState<string>(defaultSchoolId || '');
//     const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());

//     const { data: schools } = useGetAllSchools();
//     // const { data: usage, isLoading: usageLoading } = useGetMonthlyUsage(selectedSchoolId, selectedMonth);
//     // const { data: s3AiCost, isLoading: costLoading } = useGetS3AndAiCost(selectedSchoolId, selectedMonth);
//     // const { data: ec2Cost, isLoading: ec2Loading } = useGetLiveEc2CostShare(selectedSchoolId);


//     const isCurrentMonth = selectedMonth === getCurrentMonth();

//     const { data: usage, isLoading: usageLoading } = useGetMonthlyUsage(!isCurrentMonth ? selectedSchoolId : undefined, selectedMonth);
//     const { data: liveMongo, isLoading: mongoLoading } = useGetLiveMongoCostShare(isCurrentMonth ? selectedSchoolId : undefined);
//     const { data: liveEc2, isLoading: ec2Loading } = useGetLiveEc2CostShare(isCurrentMonth ? selectedSchoolId : undefined);
//     const { data: liveS3Ai, isLoading: s3AiLoading } = useGetS3AndAiCost(isCurrentMonth ? selectedSchoolId : undefined, selectedMonth);

//     const mongoData = isCurrentMonth ? liveMongo : usage?.database;
//     const ec2Data = isCurrentMonth ? liveEc2 : usage?.compute;
//     return (
//         <div className="w-full max-w-full h-full max-full overflow-y-auto mx-auto p-2 space-y-6">

//             <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//                 <div>
//                     <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
//                         <i className="fas fa-chart-line text-primary"></i>
//                         Monthly Usage & Cost
//                     </h1>
//                     <p className="text-sm text-muted mt-1">View infrastructure usage and cost breakdown per school.</p>
//                 </div>

//                 <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
//                     <SearchSelect
//                         options={schools?.map((school) => ({ label: school.name, value: school._id })) ?? []}
//                         value={selectedSchoolId}
//                         onChange={(opt: any) => setSelectedSchoolId(opt?.value)}
//                         placeholder="Select school..."
//                     />

//                     <input
//                         type="month"
//                         value={selectedMonth}
//                         onChange={(e) => setSelectedMonth(e.target.value)}
//                         className="w-full sm:w-44 px-3 py-2 rounded-md border border-border bg-surface text-foreground text-sm focus:outline-none focus:border-primary"
//                     />
//                 </div>
//             </header>

//             {/* Row 1: Storage (S3) + AI (Gemini) */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                 <div className="bg-surface border border-border rounded-lg p-4">
//                     <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
//                         <i className="fas fa-database text-primary"></i>
//                         Storage (S3)
//                     </h2>
//                     {usageLoading || s3AiLoading ? (
//                         <p className="text-sm text-muted">Loading...</p>
//                     ) : (
//                         <div className="space-y-1 text-sm text-foreground">
//                             <p>Uploads: <span className="font-medium">{usage?.storage.uploads ?? 0}</span></p>
//                             <p>Downloads: <span className="font-medium">{usage?.storage.downloads ?? 0}</span></p>
//                             <p>Storage Used: <span className="font-medium">{((usage?.storage.storageBytes ?? 0) / 1e9).toFixed(2)} GB</span></p>
//                             <p className="pt-2 text-base font-bold text-primary">
//                                 ₹{(s3AiCost?.s3CostINR ?? 0).toFixed(2)}
//                             </p>
//                         </div>
//                     )}
//                 </div>

//                 <div className="bg-surface border border-border rounded-lg p-4">
//                     <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
//                         <i className="fas fa-robot text-primary"></i>
//                         AI (Gemini)
//                     </h2>
//                     {usageLoading || costLoading ? (
//                         <p className="text-sm text-muted">Loading...</p>
//                     ) : (
//                         <div className="space-y-1 text-sm text-foreground">
//                             <p>Calls: <span className="font-medium">{usage?.ai.calls ?? 0}</span></p>
//                             <p>Prompt Tokens: <span className="font-medium">{usage?.ai.promptTokens ?? 0}</span></p>
//                             <p>Completion Tokens: <span className="font-medium">{usage?.ai.completionTokens ?? 0}</span></p>
//                             <p className="pt-2 text-base font-bold text-primary">
//                                 ₹{(s3AiCost?.aiCostINR ?? 0).toFixed(2)}
//                             </p>
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* Row 2: MongoDB + EC2 */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                 <div className="bg-surface border border-border rounded-lg p-4">
//                     <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
//                         <i className="fas fa-leaf text-primary"></i>
//                         MongoDB
//                         {mongoData?.isFreeTier && (
//                             <span className="ml-auto text-xs font-medium px-2 py-0.5 rounded-full bg-primary-soft text-primary">
//                                 Free Tier
//                             </span>
//                         )}
//                     </h2>
//                     {mongoLoading || usageLoading ? (
//                         <p className="text-sm text-muted">Loading...</p>
//                     ) : (
//                         <div className="space-y-1 text-sm text-foreground">
//                             <p>Students: <span className="font-medium">{mongoData?.schoolStudents ?? mongoData?.studentCount ?? 0}</span></p>
//                             <p>Student Records: <span className="font-medium">{mongoData?.studentRecordCount ?? 0}</span></p>
//                             <p className="pt-2 text-base font-bold text-primary">
//                                 ₹{(mongoData?.costShare ?? 0).toFixed(2)}
//                             </p>
//                         </div>
//                     )}
//                 </div>

//                 <div className="bg-surface border border-border rounded-lg p-4">
//                     <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
//                         <i className="fas fa-server text-primary"></i>
//                         EC2
//                     </h2>
//                     {ec2Loading ? (
//                         <p className="text-sm text-muted">Loading...</p>
//                     ) : (
//                         <div className="space-y-1 text-sm text-foreground">
//                             <p>Per Hour: <span className="font-medium">₹{(ec2Cost?.costPerHourINR ?? 0).toFixed(2)}</span></p>
//                             <p>Projected total ec2 (this month): <span className="font-medium">₹{(ec2Cost?.totalEc2Bill ?? 0).toFixed(2)}</span></p>
//                             <p className="pt-2 text-base font-bold text-primary">
//                                 cost share for this school ₹{(ec2Cost?.costShare ?? 0).toFixed(2)}
//                             </p>
//                         </div>
//                     )}
//                 </div>
//             </div>

//         </div>
//     );
// };

// export default MonthlyUsage;



import { useState } from 'react';
import { useAuthData } from '../../hooks/useAuthData';
import { useGetAllSchools } from '../../api_services/schoolConfig_api/schoolapi';
import { useGetLiveEc2CostShare, useGetLiveMongoCostShare, useGetMonthlyUsage, useGetS3AndAiCost } from '../../api_services/monthlyUsage_api/monthlyUsageApi';
import { SearchSelect } from '../../shared/ui/SearchSelect';

const getCurrentMonth = () => new Date().toISOString().slice(0, 7);

const MonthlyUsage = () => {
    const { schoolId: defaultSchoolId } = useAuthData();

    const [selectedSchoolId, setSelectedSchoolId] = useState<string>(defaultSchoolId || '');
    const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());

    const { data: schools } = useGetAllSchools();

    const isCurrentMonth = selectedMonth === getCurrentMonth();

    // Raw counts + S3/AI cost: always fetched for the selected month, live-updated regardless of current/past
    const { data: usage, isLoading: usageLoading } = useGetMonthlyUsage(selectedSchoolId, selectedMonth);
    const { data: s3AiCost, isLoading: s3AiLoading } = useGetS3AndAiCost(selectedSchoolId, selectedMonth);

    // Mongo/EC2 costShare: only finalized by the cron at month-end, so use live calc for current month only
    const { data: liveMongo, isLoading: mongoLoading } = useGetLiveMongoCostShare(isCurrentMonth ? selectedSchoolId : undefined);
    const { data: liveEc2, isLoading: ec2Loading } = useGetLiveEc2CostShare(isCurrentMonth ? selectedSchoolId : undefined);

    // const mongoData = isCurrentMonth ? liveMongo : usage?.database;
    // const ec2Data = isCurrentMonth ? liveEc2 : usage?.compute;


    const mongoDisplay = isCurrentMonth && liveMongo
        ? {
            studentCount: liveMongo.schoolStudents,
            studentRecordCount: liveMongo.studentRecordCount,
            costShare: liveMongo.costShare,
            isFreeTier: liveMongo.isFreeTier,
        }
        : {
            studentCount: usage?.database.studentCount ?? 0,
            studentRecordCount: usage?.database.studentRecordCount ?? 0,
            costShare: usage?.database.costShare ?? 0,
            isFreeTier: false,
        };

    const ec2Display = isCurrentMonth && liveEc2
        ? {
            costPerHourINR: liveEc2.costPerHourINR,
            totalEc2Bill: liveEc2.totalEc2Bill,
            costShare: liveEc2.costShare,
        }
        : {
            costPerHourINR: 0,
            totalEc2Bill: 0,
            costShare: usage?.compute.costShare ?? 0,
        };



    return (
        <div className="w-full max-w-full h-full max-full overflow-y-auto mx-auto p-2  space-y-6">

            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-chart-line text-primary"></i>
                        Monthly Usage & Cost
                    </h1>
                    <p className="text-sm text-muted mt-1">View infrastructure usage and cost breakdown per school.</p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                    <SearchSelect
                        options={schools?.map((school) => ({ label: school.name, value: school._id })) ?? []}
                        value={selectedSchoolId}
                        onChange={(opt: any) => setSelectedSchoolId(opt?.value)}
                        placeholder="Select school..."
                    />

                    <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="w-full sm:w-44 px-3 py-2 rounded-md border border-border bg-surface text-foreground text-sm focus:outline-none focus:border-primary"
                    />
                </div>
            </header>
            {/* 
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface border border-border rounded-lg p-4">
                    <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
                        <i className="fas fa-database text-primary"></i>
                        Storage (S3)
                    </h2>
                    {usageLoading || s3AiLoading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <div className="space-y-1 text-sm text-foreground">
                            <p>Uploads: <span className="font-medium">{usage?.storage.uploads ?? 0}</span></p>
                            <p>Downloads: <span className="font-medium">{usage?.storage.downloads ?? 0}</span></p>
                            <p>Storage Used: <span className="font-medium">{((usage?.storage.storageBytes ?? 0) / 1e9).toFixed(2)} GB</span></p>


                            <div className="pt-2 border-t border-border mt-2 text-[11px] text-muted leading-relaxed space-y-0.5">
                                <p>Storage: {(s3AiCost?.breakdown?.s3.storageGB ?? 0).toFixed(4)} GB × ${s3AiCost?.breakdown?.rates.s3StoragePerGB} × ₹{s3AiCost?.breakdown?.usdToInr} = ₹{(s3AiCost?.breakdown?.s3.storageCostINR ?? 0).toFixed(4)}</p>
                                <p>Uploads: {s3AiCost?.breakdown?.s3.uploads ?? 0} × ${s3AiCost?.breakdown?.rates.s3UploadPer1000}/1000 × ₹{s3AiCost?.breakdown?.usdToInr} = ₹{(s3AiCost?.breakdown?.s3.uploadCostINR ?? 0).toFixed(4)}</p>
                                <p>Downloads: {s3AiCost?.breakdown?.s3.downloads ?? 0} × ${s3AiCost?.breakdown?.rates.s3DownloadPer1000}/1000 × ₹{s3AiCost?.breakdown?.usdToInr} = ₹{(s3AiCost?.breakdown?.s3.downloadCostINR ?? 0).toFixed(4)}</p>
                                <p>Rate: $1 = ₹{s3AiCost?.breakdown?.usdToInr}</p>
                            </div>
                            <p className="pt-2 text-base font-bold text-primary">
                                ₹{(s3AiCost?.s3CostINR ?? 0).toFixed(2)}
                            </p>
                        </div>
                    )}
                </div>

                <div className="bg-surface border border-border rounded-lg p-4">
                    <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
                        <i className="fas fa-robot text-primary"></i>
                        AI (Gemini)
                    </h2>
                    {usageLoading || s3AiLoading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <div className="space-y-1 text-sm text-foreground">
                            <p>Calls: <span className="font-medium">{usage?.ai.calls ?? 0}</span></p>
                            <p>Prompt Tokens: <span className="font-medium">{usage?.ai.promptTokens ?? 0}</span></p>
                            <p>Completion Tokens: <span className="font-medium">{usage?.ai.completionTokens ?? 0}</span></p>
                            <div className="pt-2 border-t border-border mt-2 text-[11px] text-muted leading-relaxed space-y-0.5">
                                <p>Input: {s3AiCost?.breakdown?.ai.promptTokens ?? 0} tok × ${s3AiCost?.breakdown?.rates.geminiInputPer1M}/1M × ₹{s3AiCost?.breakdown?.usdToInr} = ₹{(s3AiCost?.breakdown?.ai.inputCostINR ?? 0).toFixed(5)}</p>
                                <p>Output: {s3AiCost?.breakdown?.ai.completionTokens ?? 0} tok × ${s3AiCost?.breakdown?.rates.geminiOutputPer1M}/1M × ₹{s3AiCost?.breakdown?.usdToInr} = ₹{(s3AiCost?.breakdown?.ai.outputCostINR ?? 0).toFixed(5)}</p>
                                <p>Rate: $1 = ₹{s3AiCost?.breakdown?.usdToInr}</p>
                            </div>
                            <p className="pt-2 text-base font-bold text-primary">
                                ₹{(s3AiCost?.aiCostINR ?? 0).toFixed(2)}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface border border-border rounded-lg p-4">
                    <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
                        <i className="fas fa-leaf text-primary"></i>
                        MongoDB
                        {mongoDisplay?.isFreeTier && (
                            <span className="ml-auto text-xs font-medium px-2 py-0.5 rounded-full bg-primary-soft text-primary">
                                Free Tier
                            </span>
                        )}
                    </h2>
                    {mongoLoading || usageLoading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <div className="space-y-1 text-sm text-foreground">
                            <p>Students: <span className="font-medium">{mongoDisplay?.studentCount ?? 0}</span></p>
                            <p>Student Records: <span className="font-medium">{mongoDisplay?.studentRecordCount ?? 0}</span></p>
                            <p className="pt-2 text-base font-bold text-primary">
                                ₹{(mongoDisplay?.costShare ?? 0).toFixed(2)}
                            </p>
                        </div>
                    )}
                </div>

                <div className="bg-surface border border-border rounded-lg p-4">
                    <h2 className="text-sm font-semibold text-muted flex items-center gap-2 mb-3">
                        <i className="fas fa-server text-primary"></i>
                        EC2
                        <span className="ml-auto text-xs font-medium px-2 py-0.5 rounded-full bg-primary-soft text-primary">
                            Total: ₹{(ec2Display?.totalEc2Bill ?? 0).toFixed(2)}
                        </span>
                    </h2>
                    {ec2Loading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <div className="space-y-1 text-sm text-foreground">
                            <p>Per Hour: <span className="font-medium">₹{(ec2Display?.costPerHourINR ?? 0).toFixed(2)}</span></p>
                            <p className="pt-2 text-base font-bold text-primary">
                                ₹{(ec2Display?.costShare ?? 0).toFixed(2)}
                            </p>
                        </div>
                    )}
                </div>
            </div> */}


            {/* Row 1: Storage (S3) + AI (Gemini) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                            <i className="fas fa-database text-primary text-sm"></i>
                        </div>
                        <div>
                            <h2 className="text-sm font-semibold text-foreground">Storage</h2>
                            <p className="text-[11px] text-muted">Amazon S3</p>
                        </div>
                    </div>

                    {usageLoading || s3AiLoading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-3 gap-2 mb-4">
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-arrow-up text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{usage?.storage.uploads ?? 0}</span>
                                        <span className="text-[10px] text-muted mt-1">Uploads</span>
                                    </div>
                                </div>
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-arrow-down text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{usage?.storage.downloads ?? 0}</span>
                                        <span className="text-[10px] text-muted mt-1">Downloads</span>
                                    </div>
                                </div>
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-hard-drive text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{((usage?.storage.storageBytes ?? 0) / 1e9).toFixed(2)}</span>
                                        <span className="text-[10px] text-muted mt-1">GB used</span>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-lg border border-border/70 divide-y divide-border/70 mb-4">
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-box-archive text-[10px] w-3"></i>
                                        Storage charge
                                        <span className="text-[10px] text-muted/60">
                                            ({(s3AiCost?.breakdown?.s3.storageGB ?? 0).toFixed(3)} GB × ${s3AiCost?.breakdown?.rates.s3StoragePerGB})
                                        </span>
                                    </span>
                                    <span className="text-xs font-mono text-foreground">₹{(s3AiCost?.breakdown?.s3.storageCostINR ?? 0).toFixed(4)}</span>
                                </div>
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-cloud-arrow-up text-[10px] w-3"></i>
                                        Upload requests
                                        <span className="text-[10px] text-muted/60">
                                            ({s3AiCost?.breakdown?.s3.uploads ?? 0} × ${s3AiCost?.breakdown?.rates.s3UploadPer1000}/1k)
                                        </span>
                                    </span>
                                    <span className="text-xs font-mono text-foreground">₹{(s3AiCost?.breakdown?.s3.uploadCostINR ?? 0).toFixed(4)}</span>
                                </div>
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-cloud-arrow-down text-[10px] w-3"></i>
                                        Download requests
                                        <span className="text-[10px] text-muted/60">
                                            ({s3AiCost?.breakdown?.s3.downloads ?? 0} × ${s3AiCost?.breakdown?.rates.s3DownloadPer1000}/1k)
                                        </span>
                                    </span>
                                    <span className="text-xs font-mono text-foreground">₹{(s3AiCost?.breakdown?.s3.downloadCostINR ?? 0).toFixed(4)}</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-lg bg-primary-soft px-3.5 py-2.5">
                                <span className="flex items-center gap-2 text-xs font-medium text-primary">
                                    <i className="fas fa-indian-rupee-sign text-[10px]"></i>
                                    Total · $1 = ₹{s3AiCost?.breakdown?.usdToInr}
                                </span>
                                <span className="text-lg font-bold text-primary">₹{(s3AiCost?.s3CostINR ?? 0).toFixed(2)}</span>
                            </div>
                        </>
                    )}
                </div>

                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                            <i className="fas fa-robot text-primary text-sm"></i>
                        </div>
                        <div>
                            <h2 className="text-sm font-semibold text-foreground">AI Usage</h2>
                            <p className="text-[11px] text-muted">Gemini</p>
                        </div>
                    </div>

                    {usageLoading || s3AiLoading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-3 gap-2 mb-4">
                                {/* <div className="rounded-lg border border-border bg-background/40 p-2.5 flex flex-col gap-1.5">
                                    <i className="fas fa-bolt text-[11px] text-muted"></i>
                                    <span className="text-lg font-semibold text-foreground leading-none">{usage?.ai.calls ?? 0}</span>
                                    <span className="text-[10px] text-muted">Calls</span>
                                </div>
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex flex-col gap-1.5">
                                    <i className="fas fa-keyboard text-[11px] text-muted"></i>
                                    <span className="text-lg font-semibold text-foreground leading-none">{usage?.ai.promptTokens ?? 0}</span>
                                    <span className="text-[10px] text-muted">Prompt tok</span>
                                </div>
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex flex-col gap-1.5">
                                    <i className="fas fa-comment-dots text-[11px] text-muted"></i>
                                    <span className="text-lg font-semibold text-foreground leading-none">{usage?.ai.completionTokens ?? 0}</span>
                                    <span className="text-[10px] text-muted">Output tok</span>
                                </div> */}

                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-bolt text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{usage?.ai.calls ?? 0}</span>
                                        <span className="text-[10px] text-muted mt-1">Calls</span>
                                    </div>
                                </div>
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-keyboard text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{usage?.ai.promptTokens ?? 0}</span>
                                        <span className="text-[10px] text-muted mt-1">Prompt tok</span>
                                    </div>
                                </div>
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-comment-dots text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{usage?.ai.completionTokens ?? 0}</span>
                                        <span className="text-[10px] text-muted mt-1">Output tok</span>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-lg border border-border/70 divide-y divide-border/70 mb-4">
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-arrow-right-to-bracket text-[10px] w-3"></i>
                                        Input tokens
                                        <span className="text-[10px] text-muted/60">
                                            ({s3AiCost?.breakdown?.ai.promptTokens ?? 0} × ${s3AiCost?.breakdown?.rates.geminiInputPer1M}/1M)
                                        </span>
                                    </span>
                                    <span className="text-xs font-mono text-foreground">₹{(s3AiCost?.breakdown?.ai.inputCostINR ?? 0).toFixed(5)}</span>
                                </div>
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-arrow-right-from-bracket text-[10px] w-3"></i>
                                        Output tokens
                                        <span className="text-[10px] text-muted/60">
                                            ({s3AiCost?.breakdown?.ai.completionTokens ?? 0} × ${s3AiCost?.breakdown?.rates.geminiOutputPer1M}/1M)
                                        </span>
                                    </span>
                                    <span className="text-xs font-mono text-foreground">₹{(s3AiCost?.breakdown?.ai.outputCostINR ?? 0).toFixed(5)}</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-lg bg-primary-soft px-3.5 py-2.5">
                                <span className="flex items-center gap-2 text-xs font-medium text-primary">
                                    <i className="fas fa-indian-rupee-sign text-[10px]"></i>
                                    Total · $1 = ₹{s3AiCost?.breakdown?.usdToInr}
                                </span>
                                <span className="text-lg font-bold text-primary">₹{(s3AiCost?.aiCostINR ?? 0).toFixed(2)}</span>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Row 2: MongoDB + EC2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                            <i className="fas fa-leaf text-primary text-sm"></i>
                        </div>
                        <div className="flex-1">
                            <h2 className="text-sm font-semibold text-foreground">Database</h2>
                            <p className="text-[11px] text-muted">MongoDB</p>
                        </div>
                        {mongoDisplay?.isFreeTier && (
                            <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full bg-primary-soft text-primary">
                                <i className="fas fa-seedling text-[9px]"></i>
                                Free Tier
                            </span>
                        )}
                    </div>

                    {mongoLoading || usageLoading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-2 mb-4">
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-user-graduate text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{mongoDisplay?.studentCount ?? 0}</span>
                                        <span className="text-[10px] text-muted mt-1">Students</span>
                                    </div>
                                </div>
                                <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                        <i className="fas fa-table-list text-[11px] text-primary"></i>
                                    </div>
                                    <div className="flex flex-col leading-tight">
                                        <span className="text-lg font-semibold text-foreground leading-none">{mongoDisplay?.studentRecordCount ?? 0}</span>
                                        <span className="text-[10px] text-muted mt-1">Records</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-lg bg-primary-soft px-3.5 py-2.5">
                                <span className="flex items-center gap-2 text-xs font-medium text-primary">
                                    <i className="fas fa-indian-rupee-sign text-[10px]"></i>
                                    Cost share
                                </span>
                                <span className="text-lg font-bold text-primary">₹{(mongoDisplay?.costShare ?? 0).toFixed(2)}</span>
                            </div>
                        </>
                    )}
                </div>

                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                            <i className="fas fa-server text-primary text-sm"></i>
                        </div>
                        <div className="flex-1">
                            <h2 className="text-sm font-semibold text-foreground">Compute</h2>
                            <p className="text-[11px] text-muted">EC2</p>
                        </div>
                        <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full bg-primary-soft text-primary">
                            <i className="fas fa-receipt text-[9px]"></i>
                           Total Bill: ₹{(ec2Display?.totalEc2Bill ?? 0).toFixed(2)}
                        </span>
                    </div>

                    {ec2Loading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <>
                            <div className="rounded-lg border border-border bg-background/40 p-2.5 flex items-center gap-2.5 mb-4">
                                <div className="w-7 h-7 rounded-md bg-primary-soft flex items-center justify-center shrink-0">
                                    <i className="fas fa-clock text-[11px] text-primary"></i>
                                </div>
                                <div className="flex flex-col leading-tight">
                                    <span className="text-lg font-semibold text-foreground leading-none">₹{(ec2Display?.costPerHourINR ?? 0).toFixed(2)}</span>
                                    <span className="text-[10px] text-muted mt-1">Per hour</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-lg bg-primary-soft px-3.5 py-2.5">
                                <span className="flex items-center gap-2 text-xs font-medium text-primary">
                                    <i className="fas fa-indian-rupee-sign text-[10px]"></i>
                                    Cost 
                                </span>
                                <span className="text-lg font-bold text-primary">₹{(ec2Display?.costShare ?? 0).toFixed(2)}</span>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MonthlyUsage;