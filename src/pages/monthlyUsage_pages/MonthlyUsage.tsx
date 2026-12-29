


import { useState } from 'react';
// import { useAuthData } from '../../hooks/useAuthData';
import { useGetAllSchools } from '../../api_services/schoolConfig_api/schoolapi';
import { useGetLiveEc2CostShare, useGetLiveMongoCostShare, useGetMonthlyUsage, useGetS3AndAiCost } from '../../api_services/monthlyUsage_api/monthlyUsageApi';
import { SearchSelect } from '../../shared/ui/SearchSelect';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatDate } from '../../utils/utils';

// const getCurrentMonth = () => new Date().toISOString().slice(0, 7);

const getCurrentMonth = () => new Date().toISOString().slice(0, 7);

// USD on-demand rate per instance type — keep this in sync with
// EC2_INSTANCE_RATES on the backend. Used only to build the ₹/hr labels
// shown in the dropdown; the actual billed rate always comes from the API.
const EC2_INSTANCE_USD_RATES: Record<string, number> = {
    't3.small': 0.0259,
    't3.medium': 0.0416,
    't3.large': 0.0832,
    't3.xlarge': 0.1664,
    'm5.large': 0.0960,
    'm5.xlarge': 0.1920,
};



const MonthlyUsageSchool = () => {
    const navigate = useNavigate()
    // const { schoolId: defaultSchoolId } = useAuthData();

    const [searchParams, _setSearchParams] = useSearchParams()

    const schoolId = searchParams.get("schoolId")


    const [selectedSchoolId, setSelectedSchoolId] = useState<string>(schoolId || '');
    const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
    const [instanceType, setInstanceType] = useState<string>('t3.small');
    const [version, setVersion] = useState<"free" | "paid">("free");


    const { data: schools } = useGetAllSchools();

    const isCurrentMonth = selectedMonth === getCurrentMonth();

    // Raw counts + S3/AI cost: always fetched for the selected month, live-updated regardless of current/past
    const { data: usage, isLoading: usageLoading } = useGetMonthlyUsage(selectedSchoolId, selectedMonth);
    const { data: s3AiCost, isLoading: s3AiLoading } = useGetS3AndAiCost(selectedSchoolId, selectedMonth);

    // Mongo/EC2 costShare: only finalized by the cron at month-end, so use live calc for current month only
    const { data: liveMongo, isLoading: mongoLoading } = useGetLiveMongoCostShare(isCurrentMonth ? selectedSchoolId : undefined, version);
    const { data: liveEc2, isLoading: ec2Loading } = useGetLiveEc2CostShare(isCurrentMonth ? selectedSchoolId : undefined, instanceType);

    // Derive the live USD→INR rate from whichever instance type is currently
    // selected (costPerHourINR / costPerHourUSD), falling back to the same
    // default the backend uses if we don't have a live value yet.
    const liveUsdToInr = liveEc2?.costPerHourUSD
        ? liveEc2.costPerHourINR / liveEc2.costPerHourUSD
        : 91.98;

    const instanceTypeOptions = (liveEc2?.availableInstanceTypes ?? Object.keys(EC2_INSTANCE_USD_RATES))
        .map(v => {
            const usdRate = EC2_INSTANCE_USD_RATES[v];
            const inrLabel = usdRate ? `₹${(usdRate * liveUsdToInr).toFixed(2)}/hr` : '';
            return { label: inrLabel ? `${v} — ${inrLabel}` : v, value: v };
        });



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
            instanceType: liveEc2.instanceType,
            costPerHourUSD: liveEc2.costPerHourUSD,
            costPerHourINR: liveEc2.costPerHourINR,
            totalEc2Bill: liveEc2.totalEc2Bill,
            costShare: liveEc2.costShare,
        }
        : {
            instanceType: usage?.compute.provider ?? '—',
            costPerHourUSD: 0,
            costPerHourINR: 0,
            totalEc2Bill: 0,
            costShare: usage?.compute.costShare ?? 0,
        };



    return (
        <div className="w-full max-w-full h-full max-full overflow-y-auto mx-auto p-2  space-y-6">

            {/* <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-start gap-3 min-w-0">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-9 h-9 cursor-pointer rounded-lg border border-border bg-surface flex items-center justify-center text-muted hover:text-foreground hover:bg-background/40 transition-colors shrink-0 mt-0.5"
                    >
                        <i className="fas fa-arrow-left text-sm"></i>
                    </button>
                    <div className="min-w-0 max-w-full">
                        <h1
                            className="text-2xl font-bold text-foreground flex items-center gap-2.5 min-w-0"
                            title={schools?.find((s) => s._id === selectedSchoolId)?.name ?? 'Select a school'}
                        >
                            <i className="fas fa-school text-primary shrink-0"></i>
                            <span className="truncate">
                                {schools?.find((s) => s._id === selectedSchoolId)?.name ?? 'Select a school'}
                            </span>
                        </h1>
                        <p className="text-sm text-muted mt-1 flex font-semibold items-center gap-1.5">
                            <i className="fas fa-indian-rupee-sign text-[11px]"></i>
                            Total cost this month:
                            <span className="font-semibold text-foreground">
                                ₹{(
                                    (s3AiCost?.s3CostINR ?? 0) +
                                    (s3AiCost?.aiCostINR ?? 0) +
                                    (mongoDisplay?.costShare ?? 0) +
                                    (ec2Display?.costShare ?? 0)
                                ).toFixed(2)}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                    <div className="flex items-center rounded-md border border-border bg-surface p-1 text-xs font-medium shrink-0">
                        <button
                            onClick={() => setVersion("free")}
                            className={`px-3 cursor-pointer py-1.5 rounded-sm flex items-center gap-1.5 transition-colors ${version === "free" ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground"}`}
                        >
                            <i className="fas fa-seedling text-[10px]"></i>
                            Free
                        </button>
                        <button
                            onClick={() => setVersion("paid")}
                            className={`px-3 cursor-pointer py-1.5 rounded-sm flex items-center gap-1.5 transition-colors ${version === "paid" ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground"}`}
                        >
                            <i className="fas fa-credit-card text-[10px]"></i>
                            Paid (M10)
                        </button>
                    </div>

                    <SearchSelect
                        options={schools?.map((school) => ({ label: school.name, value: school._id })) ?? []}
                        value={selectedSchoolId}
                        onChange={(opt: any) => setSelectedSchoolId(opt?.value)}
                        placeholder="Select school..."
                    />

                    <SearchSelect
                        options={instanceTypeOptions}
                        value={instanceType}
                        onChange={(opt: any) => setInstanceType(opt?.value)}
                        placeholder="EC2 instance type"
                    />

                    <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="w-full sm:w-44 px-3 py-2 rounded-md border border-border bg-surface text-foreground text-sm focus:outline-none focus:border-primary"
                    />
                </div>
            </header> */}

            <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex items-start gap-3 min-w-0 w-full lg:w-0 lg:flex-1">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-9 h-9 cursor-pointer rounded-lg border border-border bg-surface flex items-center justify-center text-muted hover:text-foreground hover:bg-background/40 transition-colors shrink-0 mt-0.5"
                    >
                        <i className="fas fa-arrow-left text-sm"></i>
                    </button>
                    <div className="min-w-0 flex-1">
                        <h1
                            className="text-2xl font-bold text-foreground flex items-center gap-2.5 min-w-0"
                            title={schools?.find((s) => s._id === selectedSchoolId)?.name ?? 'Select a school'}
                        >
                            <i className="fas fa-school text-primary shrink-0"></i>
                            <span className="truncate">
                                {schools?.find((s) => s._id === selectedSchoolId)?.name ?? 'Select a school'}
                            </span>
                        </h1>
                        <p className="text-sm text-muted mt-1 flex font-semibold items-center gap-1.5">
                            <i className="fas fa-indian-rupee-sign text-[11px]"></i>
                            Total cost this month:
                            <span className="font-semibold text-foreground">
                                ₹{(
                                    (s3AiCost?.s3CostINR ?? 0) +
                                    (s3AiCost?.aiCostINR ?? 0) +
                                    (mongoDisplay?.costShare ?? 0) +
                                    (ec2Display?.costShare ?? 0)
                                ).toFixed(2)}
                            </span>
                       </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row lg:items-center lg:shrink-0 gap-2 w-full lg:w-auto">
                    {/* Mongo tier toggle */}
                    <div className="flex items-center justify-center rounded-md border border-border bg-surface p-1 text-xs font-medium w-full lg:w-auto shrink-0">
                        <button
                            onClick={() => setVersion("free")}
                            className={`px-3 cursor-pointer py-1.5 rounded-sm flex items-center gap-1.5 transition-colors ${version === "free" ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground"}`}
                        >
                            <i className="fas fa-seedling text-[10px]"></i>
                            Free
                        </button>
                        <button
                            onClick={() => setVersion("paid")}
                            className={`px-3 cursor-pointer py-1.5 rounded-sm flex items-center gap-1.5 transition-colors ${version === "paid" ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground"}`}
                        >
                            <i className="fas fa-credit-card text-[10px]"></i>
                            Paid (M10)
                        </button>
                    </div>

                    <div className="w-full lg:w-auto">
                        <SearchSelect
                            options={schools?.map((school) => ({ label: school.name, value: school._id })) ?? []}
                            value={selectedSchoolId}
                            onChange={(opt: any) => setSelectedSchoolId(opt?.value)}
                            placeholder="Select school..."
                        />
                    </div>

                    <div className="lg:w-[24%] ">
                        <SearchSelect
                            options={instanceTypeOptions}
                            value={instanceType}
                            onChange={(opt: any) => setInstanceType(opt?.value)}
                            placeholder="EC2 instance type"
                        />
                    </div>

                    <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="w-full lg:w-44 px-3 py-2 rounded-md border border-border bg-surface text-foreground text-sm focus:outline-none focus:border-primary"
                    />
                </div>
            </header>

            {/* Row 1: Storage (S3) + AI (Gemini) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface border border-border rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                            <i className="fas fa-database text-primary text-sm"></i>
                        </div>
                        <div>
                            <h2 className="text-sm font-semibold text-foreground">Storage</h2>
                            <p className="text-[11px] font-medium text-muted">Amazon S3</p>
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
                                    <span className="text-xs font-medium text-foreground">₹{(s3AiCost?.breakdown?.s3.storageCostINR ?? 0).toFixed(4)}</span>
                                </div>
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-cloud-arrow-up text-[10px] w-3"></i>
                                        Upload requests
                                        <span className="text-[10px] text-muted/60">
                                            ({s3AiCost?.breakdown?.s3.uploads ?? 0} × ${s3AiCost?.breakdown?.rates.s3UploadPer1000}/1k)
                                        </span>
                                    </span>
                                    <span className="text-xs font-medium text-foreground">₹{(s3AiCost?.breakdown?.s3.uploadCostINR ?? 0).toFixed(4)}</span>
                                </div>
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-cloud-arrow-down text-[10px] w-3"></i>
                                        Download requests
                                        <span className="text-[10px] text-muted/60">
                                            ({s3AiCost?.breakdown?.s3.downloads ?? 0} × ${s3AiCost?.breakdown?.rates.s3DownloadPer1000}/1k)
                                        </span>
                                    </span>
                                    <span className="text-xs font-medium text-foreground">₹{(s3AiCost?.breakdown?.s3.downloadCostINR ?? 0).toFixed(4)}</span>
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
                            <p className="text-[11px] font-medium text-muted">Gemini</p>
                        </div>
                    </div>

                    {usageLoading || s3AiLoading ? (
                        <p className="text-sm text-muted">Loading...</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-3 gap-2 mb-4">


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
                                    <span className="text-xs font-medium text-foreground">₹{(s3AiCost?.breakdown?.ai.inputCostINR ?? 0).toFixed(5)}</span>
                                </div>
                                <div className="flex items-center justify-between px-3 py-2">
                                    <span className="flex items-center gap-2 text-xs text-muted">
                                        <i className="fas fa-arrow-right-from-bracket text-[10px] w-3"></i>
                                        Output tokens
                                        <span className="text-[10px] text-muted/60">
                                            ({s3AiCost?.breakdown?.ai.completionTokens ?? 0} × ${s3AiCost?.breakdown?.rates.geminiOutputPer1M}/1M)
                                        </span>
                                    </span>
                                    <span className="text-xs font-medium text-foreground">₹{(s3AiCost?.breakdown?.ai.outputCostINR ?? 0).toFixed(5)}</span>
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
                            <p className="text-[11px] font-medium text-muted">MongoDB</p>
                        </div>

                        <span className={`flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full shrink-0 ${mongoDisplay?.isFreeTier ? 'bg-primary-soft text-primary' : 'bg-amber-500/10 text-amber-600'}`}>
                            <i className={`fas ${mongoDisplay?.isFreeTier ? 'fa-seedling' : 'fa-credit-card'} text-[9px]`}></i>
                            {mongoDisplay?.isFreeTier ? 'Free Tier' : 'Paid (M10)'}
                        </span>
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
                            <p className="text-[11px] font-medium text-muted">EC2 · {ec2Display?.instanceType ?? '—'}</p>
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
                    {/* </div>
            </div>
        </div>
    );
};

export default MonthlyUsageSchool; */}

                </div>
            </div>

            {/* Grand total for this school */}
            <div className="bg-surface border border-border rounded-xl px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                        <i className="fas fa-wallet text-primary text-sm sm:text-base"></i>
                    </div>
                    <div>
                        <h3 className="text-sm sm:text-base font-semibold text-foreground">
                            {schools?.find((s) => s._id === selectedSchoolId)?.name ?? 'This school'} · Total Cost
                        </h3>
                        {/* <p className="text-[11px] sm:text-xs text-muted font-semibold">
                            {selectedMonth}
                        </p> */}

                        <p className="text-[11px] sm:text-xs text-muted font-semibold">
                            {formatDate(`${selectedMonth}-01`, { variant: 'month-year' })}
                        </p>
                    </div>
                </div>
                <span className="text-2xl sm:text-3xl font-bold text-primary">
                    ₹{(
                        (s3AiCost?.s3CostINR ?? 0) +
                        (s3AiCost?.aiCostINR ?? 0) +
                        (mongoDisplay?.costShare ?? 0) +
                        (ec2Display?.costShare ?? 0)
                    ).toFixed(2)}
                </span>
            </div>
        </div>
    );
};

export default MonthlyUsageSchool;