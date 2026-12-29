// import { useState } from 'react';
// import { useLocation, Outlet } from 'react-router-dom';
// // import { useGetAllSchools } from '../../api_services/schoolConfig_api/schoolapi';
// import { useGetOrgWideCostSummary } from '../../api_services/monthlyUsage_api/monthlyUsageApi';
// // import { SearchSelect } from '../../shared/ui/SearchSelect';
// import MonthlySchoolCostList from './MonthlySchoolCostList';

import { useState } from 'react';
import { useLocation, Outlet } from 'react-router-dom';
// import { useGetAllSchools } from '../../api_services/schoolConfig_api/schoolapi';
import { useGetOrgWideCostSummary } from '../../api_services/monthlyUsage_api/monthlyUsageApi';
import { SearchSelect } from '../../shared/ui/SearchSelect';
import MonthlySchoolCostList from './MonthlySchoolCostList';

// // Fallback list, used only until the API responds with availableInstanceTypes
// // (keep this in sync with EC2_INSTANCE_RATES on the backend).
// const EC2_INSTANCE_TYPE_OPTIONS = [
//     { value: 't3.small', label: 't3.small' },
//     { value: 't3.medium', label: 't3.medium' },
//     { value: 't3.large', label: 't3.large' },
//     { value: 't3.xlarge', label: 't3.xlarge' },
//     { value: 'm5.large', label: 'm5.large' },
//     { value: 'm5.xlarge', label: 'm5.xlarge' },
// ];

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




const getCurrentMonth = () => new Date().toISOString().slice(0, 7);

const MonthlyUsageMain = () => {
    const location = useLocation();

    // const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
    // const [version, setVersion] = useState<"free" | "paid">("free");

    // const { data: summary, isLoading: summaryLoading } = useGetOrgWideCostSummary(selectedMonth, version);

    const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
    const [version, setVersion] = useState<"free" | "paid">("free");
    const [instanceType, setInstanceType] = useState<string>('t3.small');

    const { data: summary, isLoading: summaryLoading } = useGetOrgWideCostSummary(selectedMonth, version, instanceType);

    // const instanceTypeOptions = (summary?.availableInstanceTypes ?? EC2_INSTANCE_TYPE_OPTIONS.map(o => o.value))
    //     .map(v => ({ value: v, label: v }));

    // summary.usdToInr is the live rate already returned by the org-wide
    // endpoint, so no re-derivation needed here (unlike the school page,
    // which only gets the rate for its one selected instance type).
    const liveUsdToInr = summary?.usdToInr ?? 91.98;

    const instanceTypeOptions = (summary?.availableInstanceTypes ?? Object.keys(EC2_INSTANCE_USD_RATES))
        .map(v => {
            const usdRate = EC2_INSTANCE_USD_RATES[v];
            const inrLabel = usdRate ? `₹${(usdRate * liveUsdToInr).toFixed(2)}/hr` : '';
            return { value: v, label: inrLabel ? `${v} — ${inrLabel}` : v };
        });


    // --- Drill-down view: render nested route when on a "single" school page ---
    if (location.pathname.includes('single')) {
        return (
            <Outlet />
        );
    }

    return (
        <div className="w-full max-w-full h-full overflow-y-auto mx-auto p-2 space-y-5">

            {/* Header */}
            <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2.5 sm:gap-3">
                        <i className="fas fa-chart-pie text-primary text-lg sm:text-xl"></i>
                        Performace Usage & Cost
                    </h1>
                    <p className="text-xs sm:text-sm  font-medium text-muted mt-1">
                        Infrastructure cost across every school, in one place.
                    </p>
                </div>

                {/* <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
                    <div className="flex items-center rounded-md border border-border bg-surface p-1 text-xs font-medium shrink-0">
                        <button
                            onClick={() => setVersion("free")}
                            className={`px-3 py-1.5 rounded-sm flex items-center gap-1.5 transition-colors ${version === "free" ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground"}`}
                        >
                            <i className="fas fa-seedling text-[10px]"></i>
                            Free
                        </button>
                        <button
                            onClick={() => setVersion("paid")}
                            className={`px-3 py-1.5 rounded-sm flex items-center gap-1.5 transition-colors ${version === "paid" ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground"}`}
                        >
                            <i className="fas fa-credit-card text-[10px]"></i>
                            Paid (M10)
                        </button>
                    </div>

                    <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="w-full sm:w-44 px-3 py-2 rounded-md border border-border bg-surface text-foreground text-sm focus:outline-none focus:border-primary"
                    />
                </div> */}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
                    {/* Mongo tier toggle */}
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

                    {/* EC2 instance type select */}
                    <SearchSelect
                        value={instanceType}
                        onChange={(val) => setInstanceType(String(val.value))}
                        options={instanceTypeOptions}
                        placeholder="EC2 instance type"
                    // className="w-full sm:w-40"
                    />

                    <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="w-full sm:w-44 px-3 py-2 rounded-md border border-border bg-surface text-foreground text-sm focus:outline-none focus:border-primary"
                    />
                </div>
            </header>

            {/* {summaryLoading ? (
                <p className="text-sm text-muted">Loading organization summary...</p> */}

            {summaryLoading ? (
                <div className="space-y-4 sm:space-y-5 animate-pulse">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="bg-surface border border-border rounded-xl p-4 sm:p-5">
                                <div className="flex items-center gap-2.5 mb-3.5">
                                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-background/60 shrink-0"></div>
                                    <div className="flex-1 space-y-1.5">
                                        <div className="h-3 w-20 rounded bg-background/60"></div>
                                        <div className="h-2.5 w-28 rounded bg-background/40"></div>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="h-2.5 w-14 rounded bg-background/40"></div>
                                    <div className="h-2.5 w-14 rounded bg-background/40"></div>
                                    <div className="h-2.5 w-14 rounded bg-background/40"></div>
                                </div>
                                <div className="rounded-lg bg-background/40 px-3 py-2 flex items-center justify-between">
                                    <div className="h-2.5 w-10 rounded bg-background/60"></div>
                                    <div className="h-4 w-16 rounded bg-background/60"></div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="bg-surface border border-border rounded-xl px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-background/60 shrink-0"></div>
                            <div className="space-y-1.5">
                                <div className="h-3.5 w-24 rounded bg-background/60"></div>
                                <div className="h-2.5 w-32 rounded bg-background/40"></div>
                            </div>
                        </div>
                        <div className="h-7 w-28 rounded bg-background/60"></div>
                    </div>
                </div>
            ) : (
                <>
                    {/* Row: Org-wide totals, 4 cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">

                        {/* S3 */}
                        <div className="bg-surface border border-border rounded-xl p-4 sm:p-5">
                            <div className="flex items-center gap-2.5 mb-3.5">
                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                                    <i className="fas fa-database text-primary text-xs sm:text-sm"></i>
                                </div>
                                <div>
                                    <h2 className="text-xs sm:text-sm font-semibold text-foreground">Storage</h2>
                                    <p className="text-[10px] sm:text-[11px] font-semibold text-muted">Amazon S3 · all schools</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-muted mb-3">
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-hard-drive text-[10px]"></i>{(summary?.breakdown.s3.storageGB ?? 0).toFixed(2)} GB</span>
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-arrow-up text-[10px]"></i>{summary?.breakdown.s3.uploads ?? 0}</span>
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-arrow-down text-[10px]"></i>{summary?.breakdown.s3.downloads ?? 0}</span>
                            </div>
                            <div className="rounded-lg bg-primary-soft px-3 py-2 flex items-center justify-between">
                                <span className="text-[11px] font-medium text-primary">Total</span>
                                <span className="text-base sm:text-lg font-bold text-primary">₹{(summary?.s3CostINR ?? 0).toFixed(2)}</span>
                            </div>
                        </div>

                        {/* AI */}
                        <div className="bg-surface border border-border rounded-xl p-4 sm:p-5">
                            <div className="flex items-center gap-2.5 mb-3.5">
                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                                    <i className="fas fa-robot text-primary text-xs sm:text-sm"></i>
                                </div>
                                <div>
                                    <h2 className="text-xs sm:text-sm font-semibold text-foreground">AI Usage</h2>
                                    <p className="text-[10px] sm:text-[11px] font-semibold text-muted">Gemini · all schools</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-muted mb-3">
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-bolt text-[10px]"></i>{summary?.breakdown.ai.calls ?? 0} calls</span>
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-keyboard text-[10px]"></i>{summary?.breakdown.ai.promptTokens ?? 0}</span>
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-comment-dots text-[10px]"></i>{summary?.breakdown.ai.completionTokens ?? 0}</span>
                            </div>
                            <div className="rounded-lg bg-primary-soft px-3 py-2 flex items-center justify-between">
                                <span className="text-[11px] font-medium text-primary">Total</span>
                                <span className="text-base sm:text-lg font-bold text-primary">₹{(summary?.aiCostINR ?? 0).toFixed(2)}</span>
                            </div>
                        </div>

                        {/* Mongo */}
                        <div className="bg-surface border border-border rounded-xl p-4 sm:p-5">
                            <div className="flex items-center gap-2.5 mb-3.5">
                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                                    <i className="fas fa-leaf text-primary text-xs sm:text-sm"></i>
                                </div>
                                <div className="flex-1">
                                    <h2 className="text-xs sm:text-sm font-semibold text-foreground">Database</h2>
                                    <p className="text-[10px] sm:text-[11px] font-semibold text-muted">MongoDB</p>
                                </div>
                                <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full bg-primary-soft text-primary shrink-0">
                                    <i className={`fas ${version === "free" ? "fa-seedling" : "fa-credit-card"} text-[9px]`}></i>
                                    {version === "free" ? "Free" : "M10"}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-muted mb-3">
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-school text-[10px]"></i>{summary?.totalSchools ?? 0} schools</span>
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-user-graduate text-[10px]"></i>{summary?.totalStudents ?? 0} students</span>
                            </div>
                            <div className="rounded-lg bg-primary-soft px-3 py-2 flex items-center justify-between">
                                <span className="text-[11px] font-medium text-primary">Total</span>
                                <span className="text-base sm:text-lg font-bold text-primary">₹{(summary?.mongoCostINR ?? 0).toFixed(2)}</span>
                            </div>
                        </div>

                        {/* EC2 */}
                        <div className="bg-surface border border-border rounded-xl p-4 sm:p-5">
                            <div className="flex items-center gap-2.5 mb-3.5">
                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                                    <i className="fas fa-server text-primary text-xs sm:text-sm"></i>
                                </div>
                                {/* <div>
                                    <h2 className="text-xs sm:text-sm font-semibold text-foreground">Compute</h2>
                                    <p className="text-[10px] sm:text-[11px]  font-semibold text-muted">EC2 · t3.small</p>
                                </div> */}

                                <div>
                                    <h2 className="text-xs sm:text-sm font-semibold text-foreground">Compute</h2>
                                    <p className="text-[10px] sm:text-[11px]  font-semibold text-muted">EC2 · {summary?.instanceType ?? instanceType}</p>
                                </div>
                            </div>
                            {/* <div className="flex items-center text-[11px] text-muted mb-3">
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-calendar-days text-[10px]"></i>Flat monthly bill</span>
                            </div> */}

                            <div className="flex items-center justify-between text-[11px] text-muted mb-3">
                                <span className="flex items-center font-medium gap-1.5"><i className="fas fa-calendar-days text-[10px]"></i>Flat monthly bill</span>
                                <span className="flex items-center gap-1.5 font-medium text-foreground">₹{(summary?.ec2CostINR ?? 0).toFixed(2)}</span>
                            </div>
                            <div className="rounded-lg bg-primary-soft px-3 py-2 flex items-center justify-between">
                                <span className="text-[11px] font-medium text-primary">Total</span>
                                <span className="text-base sm:text-lg font-bold text-primary">₹{(summary?.ec2CostINR ?? 0).toFixed(2)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Grand total banner */}
                    <div className="bg-surface border border-border rounded-xl px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-primary-soft flex items-center justify-center shrink-0">
                                <i className="fas fa-wallet text-primary text-sm sm:text-base"></i>
                            </div>
                            <div>
                                <h3 className="text-sm sm:text-base font-semibold text-foreground">Grand Total</h3>
                                <p className="text-[11px] sm:text-xs text-muted font-semibold flex items-center gap-1.5">
                                    {/* <i className="fas fa-indian-rupee-sign text-[10px]"></i> */}
                                    $1 = ₹{summary?.usdToInr?.toFixed(2) ?? '—'}
                                    {/* · {selectedMonth} */}
                                </p>
                            </div>
                        </div>
                        <span className="text-2xl sm:text-3xl font-bold text-primary">
                            ₹{(summary?.grandTotalINR ?? 0).toFixed(2)}
                        </span>
                    </div>
                </>
            )
            }

            {/* Per-school drill-down */}
            {/* <MonthlySchoolCostList month={selectedMonth} version={version} /> */}
            <MonthlySchoolCostList month={selectedMonth} version={version} instanceType={instanceType} />
        </div >
    );
};

export default MonthlyUsageMain;