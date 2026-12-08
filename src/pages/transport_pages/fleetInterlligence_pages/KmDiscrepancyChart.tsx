// import { useMemo } from "react";
// import { Doughnut } from "react-chartjs-2";
// import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
// import {
//     useGetKmDiscrepancyReport,
//     type IFleetIntelligenceParams,
// } from "../../../api_services/transport_api/fleetIntelligenceApi";

// ChartJS.register(ArcElement, Tooltip, Legend);

// interface KmDiscrepancyChartProps {
//     params: IFleetIntelligenceParams;
// }

// // Chart slice colors deliberately aren't the brand tokens — a flagged/ok
// // split needs red/green contrast regardless of the app's primary color.
// const CHART_COLORS = {
//     ok: "#22c55e",
//     flagged: "#ef4444",
// }

// interface KmDiscrepancyChartProps {
//     params: IFleetIntelligenceParams;
//     enabled?: boolean;
// }

// export default function KmDiscrepancyChart({ params, enabled = true }: KmDiscrepancyChartProps) {
//     // const { data, isLoading, isError, error } = useGetKmDiscrepancyReport(params, enabled);


//     // ---- TEMP: dummy data for UI testing, remove before shipping ----
//     const isLoading = false;
//     const isError = false;
//     const error: Error | null = null;
//     const data = {
//         ok: true,
//         rangeType: "month",
//         startDate: "2026-11-01T00:00:00.000Z",
//         endDate: "2026-11-30T00:00:00.000Z",
//         thresholdPct: 8,
//         flaggedCount: 4,
//         data: [
//             {
//                 tripId: "t1",
//                 busId: { _id: "b1", busNumber: "Bus No 1001", registrationNo: "TN-59-AB-1234" },
//                 date: "2026-11-02T00:00:00.000Z",
//                 kmRun: 42,
//                 trackedKm: 38.5,
//                 gapKm: 3.5,
//                 gapPct: 9.1,
//                 flagged: true,
//             },
//             {
//                 tripId: "t2",
//                 busId: { _id: "b2", busNumber: "TN-BQ-2026", registrationNo: "TN-59-CD-5678" },
//                 date: "2026-11-03T00:00:00.000Z",
//                 kmRun: 30,
//                 trackedKm: 29.2,
//                 gapKm: 0.8,
//                 gapPct: 2.7,
//                 flagged: false,
//             },
//             {
//                 tripId: "t3",
//                 busId: { _id: "b3", busNumber: "TN-BQ-2025", registrationNo: "TN-59-EF-9012" },
//                 date: "2026-11-04T00:00:00.000Z",
//                 kmRun: 55,
//                 trackedKm: 50.1,
//                 gapKm: 4.9,
//                 gapPct: 9.8,
//                 flagged: true,
//             },
//             {
//                 tripId: "t4",
//                 busId: { _id: "b4", busNumber: "TN-BQ-2027", registrationNo: "TN-59-GH-3456" },
//                 date: "2026-11-05T00:00:00.000Z",
//                 kmRun: 20,
//                 trackedKm: 19.7,
//                 gapKm: 0.3,
//                 gapPct: 1.5,
//                 flagged: false,
//             },
//             {
//                 tripId: "t5",
//                 busId: { _id: "b5", busNumber: "TN-BQ-2028", registrationNo: "TN-59-IJ-7890" },
//                 date: "2026-11-06T00:00:00.000Z",
//                 kmRun: 18,
//                 trackedKm: 17.6,
//                 gapKm: 0.4,
//                 gapPct: 2.3,
//                 flagged: false,
//             },
//         ],
//     };

//     const totalRows = data?.data?.length ?? 0;
//     const flaggedCount = data?.flaggedCount ?? 0;
//     const okCount = totalRows - flaggedCount;

//     const chartData = useMemo(
//         () => ({
//             labels: ["Within threshold", "Flagged"],
//             datasets: [
//                 {
//                     data: [okCount, flaggedCount],
//                     backgroundColor: [CHART_COLORS.ok, CHART_COLORS.flagged],
//                     borderWidth: 0,
//                 },
//             ],
//         }),
//         [okCount, flaggedCount]
//     );

//     return (
//         <div className="w-full rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
//             <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
//                 <h2 className="text-base font-semibold text-foreground">Odometer vs GPS km</h2>
//                 {enabled && !isLoading && !isError && data && (
//                     <span className="text-xs text-muted font-medium">Threshold: {data.thresholdPct}% gap</span>
//                 )}
//             </div>

//             {!enabled ? (
//                 <div className="relative h-40 w-full overflow-hidden rounded-xl border border-dashed border-border">
//                     <style>{`
//             @keyframes chartShimmer {
//                 100% { transform: translateX(100%); }
//             }
//         `}</style>
//                     <div
//                         className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-border-soft to-transparent"
//                         style={{ animation: "chartShimmer 1.5s infinite" }}
//                     />
//                 </div>
//             ) : isLoading ? (
//                 <div className="flex flex-col items-center gap-4 animate-pulse">
//                     <div className="h-40 w-40 shrink-0 rounded-full bg-border-soft"></div>
//                     <div className="flex w-full flex-col gap-3">
//                         <div className="flex items-center justify-between border-b border-border-soft pb-2">
//                             <div className="h-3 w-24 rounded bg-border-soft"></div>
//                             <div className="h-3 w-8 rounded bg-border-soft"></div>
//                         </div>
//                         <div className="flex items-center justify-between border-b border-border-soft pb-2">
//                             <div className="h-3 w-16 rounded bg-border-soft"></div>
//                             <div className="h-3 w-8 rounded bg-border-soft"></div>
//                         </div>
//                         <div className="flex items-center justify-between pb-2">
//                             <div className="h-3 w-28 rounded bg-border-soft"></div>
//                             <div className="h-3 w-8 rounded bg-border-soft"></div>
//                         </div>
//                     </div>
//                 </div>
//             ) : isError ? (
//                 <div className="w-full rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
//                     Couldn&apos;t load km discrepancy report{error instanceof Error ? `: ${error.message}` : "."}
//                 </div>
//             ) : totalRows === 0 ? (
//                 <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
//                     <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
//                         <i className="fas fa-road-circle-exclamation text-xl text-muted"></i>
//                     </div>
//                     <div>
//                         <p className="text-sm font-semibold text-foreground">No odometer entries yet</p>
//                         <p className="mt-1 text-xs font-medium text-muted">
//                             No trips with a manually entered km for this range yet.
//                         </p>
//                     </div>
//                 </div>
//             ) : (
//                 <div className="flex flex-col items-center gap-4">
//                     <div className="relative h-40 w-40 shrink-0">
//                         <Doughnut
//                             data={chartData}
//                             options={{
//                                 maintainAspectRatio: false,
//                                 cutout: "65%",
//                                 plugins: { legend: { position: "bottom" } },
//                             }}
//                         />
//                     </div>
//                     <div className="flex w-full flex-col gap-2 text-sm">
//                         <div className="flex items-center justify-between border-b border-border-soft pb-2">
//                             <span className="text-muted">Trips compared</span>
//                             <span className="font-semibold text-foreground">{totalRows}</span>
//                         </div>
//                         <div className="flex items-center justify-between border-b border-border-soft pb-2">
//                             <span className="text-muted">Flagged</span>
//                             <span className="font-semibold text-danger">{flaggedCount}</span>
//                         </div>
//                         <div className="flex items-center justify-between pb-2">
//                             <span className="text-muted">Within threshold</span>
//                             <span className="font-semibold text-success">{okCount}</span>
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );

// }

import { useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import {
    useGetKmComparisonSummary,
    type IFleetIntelligenceParams,
} from "../../../api_services/transport_api/fleetIntelligenceApi";

ChartJS.register(ArcElement, Tooltip, Legend);

interface KmDiscrepancyChartProps {
    params: IFleetIntelligenceParams;
    enabled?: boolean;
}

const CHART_COLORS = {
    odometer: "#3b82f6",
    gps: "#22c55e",
}; 

export default function KmDiscrepancyChart({ params, enabled = true }: KmDiscrepancyChartProps) {
    const { data, isLoading, isError, error } = useGetKmComparisonSummary(params, enabled);

    const summary = data?.data;
    const gapKm = summary ? Number(Math.abs(summary.totalKmRun - summary.totalTrackedKm).toFixed(1)) : 0;

    const chartData = useMemo(
        () => ({
            labels: ["Odometer km", "GPS tracked km"],
            datasets: [
                {
                    data: [summary?.totalKmRun ?? 0, summary?.totalTrackedKm ?? 0],
                    backgroundColor: [CHART_COLORS.odometer, CHART_COLORS.gps],
                    borderWidth: 0,
                },
            ],
        }),
        [summary]
    );

    return (
        <div className="w-full rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center gap-2">
                <i className="fas fa-road text-primary"></i>
                <h2 className="text-sm font-semibold text-foreground">Odometer vs GPS km</h2>
            </div>

            {!enabled ? (
                <div className="relative h-32 w-full overflow-hidden rounded-xl border border-dashed border-border">
                    <style>{`
                        @keyframes kmChartShimmer {
                            100% { transform: translateX(100%); }
                        }
                    `}</style>
                    <div
                        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-border-soft to-transparent"
                        style={{ animation: "kmChartShimmer 1.5s infinite" }}
                    />
                </div>
            ) : isLoading ? (
                <div className="flex flex-col items-center gap-4 animate-pulse">
                    <div className="h-36 w-36 shrink-0 rounded-full bg-border-soft"></div>
                    <div className="grid w-full grid-cols-2 gap-3">
                        <div className="h-16 rounded-xl bg-border-soft"></div>
                        <div className="h-16 rounded-xl bg-border-soft"></div>
                    </div>
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger/10">
                        <i className="fas fa-triangle-exclamation text-xl text-danger"></i>
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-danger">Couldn&apos;t load km comparison</p>
                        {error instanceof Error && <p className="mt-1 text-xs text-muted">{error.message}</p>}
                    </div>
                </div>
            ) : !summary || summary.tripsCompared === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
                        <i className="fas fa-road-circle-exclamation text-xl text-muted"></i>
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-foreground">No odometer entries yet</p>
                        <p className="mt-1 text-xs text-muted">
                            No trips with a manually entered km for this range yet.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center gap-4">
                    <div className="relative h-36 w-36 shrink-0">
                        <Doughnut
                            data={chartData}
                            options={{
                                maintainAspectRatio: false,
                                cutout: "65%",
                                plugins: { legend: { display: false } },
                            }}
                        />
                    </div>
                    <div className="grid w-full grid-cols-2 gap-3">
                        <div className="rounded-xl bg-sub-header p-4">
                            <div className="mb-1 flex items-center gap-1.5">
                                <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: CHART_COLORS.odometer }}
                                ></span>
                                <p className="text-xs font-medium text-muted">Odometer km</p>
                            </div>
                            <p className="text-2xl font-bold text-foreground">{summary.totalKmRun}</p>
                        </div>
                        <div className="rounded-xl bg-sub-header p-4">
                            <div className="mb-1 flex items-center gap-1.5">
                                <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: CHART_COLORS.gps }}
                                ></span>
                                <p className="text-xs font-medium text-muted">GPS tracked km</p>
                            </div>
                            <p className="text-2xl font-bold text-foreground">{summary.totalTrackedKm}</p>
                        </div>
                    </div>
                    <div className="flex w-full items-center justify-between border-t border-border-soft pt-3">
                        <span className="text-xs text-muted">Gap</span>
                        <span className={`text-sm font-semibold ${gapKm > 0 ? "text-danger" : "text-success"}`}>
                            {gapKm} km
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}   