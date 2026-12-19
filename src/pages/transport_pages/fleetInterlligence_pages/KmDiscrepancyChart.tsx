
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

    // const summary = data?.data;
    // const gapKm = summary ? Number(Math.abs(summary.totalKmRun - summary.totalTrackedKm).toFixed(1)) : 0;

    // const chartData = useMemo(
    //     () => ({
    //         labels: ["Odometer km", "GPS tracked km"],
    //         datasets: [
    //             {
    //                 data: [summary?.totalKmRun ?? 0, summary?.totalTrackedKm ?? 0],
    //                 backgroundColor: [CHART_COLORS.odometer, CHART_COLORS.gps],
    //                 borderWidth: 0,
    //             },
    //         ],
    //     }),
    //     [summary]
    // );

    const summary = data?.data;
    const totalKmRun = summary?.totalKmRun ?? 0;
    const totalTrackedKm = summary?.totalTrackedKm ?? 0;
    const gapKm = Number(Math.abs(totalKmRun - totalTrackedKm).toFixed(1));
    const hasAnyKm = totalKmRun > 0 || totalTrackedKm > 0;

    const chartData = useMemo(
        () => ({
            labels: ["Odometer km", "GPS tracked km"],
            datasets: [
                {
                    // Doughnut can't render a 0/0 split, so use an equal placeholder
                    // only when both are truly zero — the stat cards below still show real 0s.
                    data: hasAnyKm ? [totalKmRun, totalTrackedKm] : [1, 1],
                    backgroundColor: [CHART_COLORS.odometer, CHART_COLORS.gps],
                    borderWidth: 0,
                },
            ],
        }),
        [totalKmRun, totalTrackedKm, hasAnyKm]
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
                // ) : !summary || summary.tripsCompared === 0 ? (
                //     <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                //         <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
                //             <i className="fas fa-road-circle-exclamation text-xl text-muted"></i>
                //         </div>
                //         <div>
                //             <p className="text-sm font-semibold text-foreground">No odometer entries yet</p>
                //             <p className="mt-1 text-xs text-muted">
                //                 No trips with a manually entered km for this range yet.
                //             </p>
                //         </div>
                //     </div>
            ) : (
                // <div className="flex flex-col items-center gap-4">
                //     <div className="relative h-36 w-36 shrink-0">
                //         <Doughnut
                //             data={chartData}
                //             options={{
                //                 maintainAspectRatio: false,
                //                 cutout: "65%",
                //                 plugins: { legend: { display: false } },
                //             }}
                //         />
                //     </div>
                //     <div className="grid w-full grid-cols-2 gap-3">
                //         <div className="rounded-xl bg-sub-header p-4">
                //             <div className="mb-1 flex items-center gap-1.5">
                //                 <span
                //                     className="h-2 w-2 rounded-full"
                //                     style={{ backgroundColor: CHART_COLORS.odometer }}
                //                 ></span>
                //                 <p className="text-xs font-medium text-muted">Odometer km</p>
                //             </div>
                //             <p className="text-2xl font-bold text-foreground">{summary.totalKmRun}</p>
                //         </div>
                //         <div className="rounded-xl bg-sub-header p-4">
                //             <div className="mb-1 flex items-center gap-1.5">
                //                 <span
                //                     className="h-2 w-2 rounded-full"
                //                     style={{ backgroundColor: CHART_COLORS.gps }}
                //                 ></span>
                //                 <p className="text-xs font-medium text-muted">GPS tracked km</p>
                //             </div>
                //             <p className="text-2xl font-bold text-foreground">{summary.totalTrackedKm}</p>
                //         </div>
                //     </div>

                <div className="flex flex-col items-center gap-4">
                    <div className="relative h-36 w-36 shrink-0">
                        <Doughnut
                            data={chartData}
                            options={{
                                maintainAspectRatio: false,
                                cutout: "65%",
                                plugins: {
                                    legend: { display: false },
                                    tooltip: { enabled: hasAnyKm },
                                },
                            }}
                        />
                        {!hasAnyKm && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-[11px] font-medium text-muted">No km yet</span>
                            </div>
                        )}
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
                            <p className="text-2xl font-bold text-foreground">{totalKmRun}</p>
                        </div>
                        <div className="rounded-xl bg-sub-header p-4">
                            <div className="mb-1 flex items-center gap-1.5">
                                <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: CHART_COLORS.gps }}
                                ></span>
                                <p className="text-xs font-medium text-muted">GPS tracked km</p>
                            </div>
                            <p className="text-2xl font-bold text-foreground">{totalTrackedKm}</p>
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