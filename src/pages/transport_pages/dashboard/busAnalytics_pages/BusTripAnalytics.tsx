// import { useMemo } from 'react';
// import {
//     Chart as ChartJS,
//     CategoryScale,
//     LinearScale,
//     BarElement,
//     Title,
//     Tooltip,
//     Legend,
// } from 'chart.js';
// import { Bar } from 'react-chartjs-2';
// import type { RangeType } from './BusAnalyticsMain';
// import { useGetBusTripAnalytics } from '../../../../api_services/transport_api/dailyTripLogApi';

// ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// interface BusTripAnalyticsProps {
//     busId: string;
//     rangeType: RangeType;
//     dateParams: { rangeType: RangeType; startDate?: string; endDate?: string };
// }

// export default function BusTripAnalytics({ busId, rangeType, dateParams }: BusTripAnalyticsProps) {
//     const { data, isLoading, isError } = useGetBusTripAnalytics(busId, dateParams);

//     const isYearView = rangeType === 'year';

//     const chartData = useMemo(() => {
//         if (!data) return null;

//         const trend = isYearView ? data.monthlyTrend : data.dailyTrend;
//         const labels = trend?.map((t: any) => (isYearView ? t.month : t.date)) || [];
//         const values = trend?.map((t: any) => t.totalKmRun) || [];

//         return {
//             labels,
//             datasets: [
//                 {
//                     label: 'Km Run',
//                     data: values,
//                     backgroundColor: 'rgba(99, 102, 241, 0.7)',
//                     borderRadius: 4,
//                     maxBarThickness: 36,
//                 },
//             ],
//         };
//     }, [data, isYearView]);

//     const chartOptions = {
//         responsive: true,
//         maintainAspectRatio: false,
//         plugins: {
//             legend: { display: false },
//             tooltip: {
//                 callbacks: {
//                     label: (ctx: any) => `${ctx.parsed.y} km`,
//                 },
//             },
//         },
//         scales: {
//             x: {
//                 ticks: { font: { size: 10 } },
//                 grid: { display: false },
//             },
//             y: {
//                 ticks: { font: { size: 10 } },
//                 grid: { color: 'rgba(0,0,0,0.05)' },
//             },
//         },
//     };

//     if (isLoading) {
//         return (
//             <div className="bg-surface border border-border rounded-xl p-6 flex items-center justify-center shadow-sm">
//                 <i className="fas fa-circle-notch fa-spin text-primary text-xl"></i>
//             </div>
//         );
//     }

//     if (isError || !data) {
//         return (
//             <div className="bg-surface border border-border rounded-xl p-6 text-center text-danger text-sm shadow-sm">
//                 Failed to load trip analytics.
//             </div>
//         );
//     }

//     const { summary } = data;

//     return (
//         <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">
//             <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
//                 <i className="fas fa-road text-primary"></i>
//                 Trip / Distance
//             </h4>

//             {/* Summary Cards */}
//             <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
//                 <StatCard label="Total Km" value={`${summary.totalKmRun || 0} km`} icon="fa-route" />
//                 <StatCard label="Total Trips" value={summary.totalTrips || 0} icon="fa-flag-checkered" />
//                 <StatCard label="Avg Km / Trip" value={`${(summary.avgKmPerTrip || 0).toFixed(1)} km`} icon="fa-chart-simple" />
//                 <StatCard label="Max in a Day" value={`${summary.maxKmInADay || 0} km`} icon="fa-arrow-trend-up" />
//             </div>

//             {/* Chart */}
//             <div className="h-[220px] sm:h-[280px] w-full">
//                 {chartData && chartData.labels.length > 0 ? (
//                     <Bar data={chartData} options={chartOptions} />
//                 ) : (
//                     <div className="h-full flex items-center justify-center text-muted text-sm">
//                         No trip data for this range.
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// }

// const StatCard = ({ label, value, icon }: { label: string; value: string | number; icon: string }) => (
//     <div className="bg-background border border-border/60 rounded-lg p-3 flex flex-col gap-1">
//         <div className="flex items-center gap-1.5 text-muted text-[10px] font-semibold uppercase tracking-wide">
//             <i className={`fas ${icon}`}></i>
//             {label}
//         </div>
//         <p className="text-sm sm:text-base font-bold text-foreground">{value}</p>
//     </div>
// );


import { useMemo } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { RangeType } from './BusAnalyticsMain';
import { useGetBusTripAnalytics } from '../../../../api_services/transport_api/dailyTripLogApi';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface BusTripAnalyticsProps {
    busId: string;
    rangeType: RangeType;
    dateParams: { rangeType: RangeType; startDate?: string; endDate?: string };
}

// Builds a full list of date (or month) labels between start/end, so the chart
// always shows an x-axis — even when there's zero data in that range.
function buildFallbackLabels(startDate: string, endDate: string, isYearView: boolean): string[] {
    const labels: string[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isYearView) {
        const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
        while (cursor <= end) {
            labels.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`);
            cursor.setMonth(cursor.getMonth() + 1);
        }
    } else {
        const cursor = new Date(start);
        while (cursor <= end) {
            labels.push(cursor.toISOString().slice(0, 10));
            cursor.setDate(cursor.getDate() + 1);
        }
    }
    return labels;
}

export default function BusTripAnalytics({ busId, rangeType, dateParams }: BusTripAnalyticsProps) {
    const { data, isLoading, isError } = useGetBusTripAnalytics(busId, dateParams);

    const isYearView = rangeType === 'year';

    const chartData = useMemo(() => {
        if (!data) return null;

        const trend = isYearView ? data.monthlyTrend : data.dailyTrend;

        // full label list for the whole range (so dates always show, even with no entries)
        const allLabels = data.range?.startDate && data.range?.endDate
            ? buildFallbackLabels(data.range.startDate, data.range.endDate, isYearView)
            : (trend || []).map((t: any) => (isYearView ? t.month : t.date));

        const valueMap = new Map(
            (trend || []).map((t: any) => [isYearView ? t.month : t.date, t.totalKmRun])
        );

        const values = allLabels.map((label:any) => valueMap.get(label) || 0);

        return {
            labels: allLabels,
            datasets: [
                {
                    label: 'Km Run',
                    data: values,
                    backgroundColor: 'rgba(99, 102, 241, 0.7)',
                    borderRadius: 4,
                    maxBarThickness: 36,
                },
            ],
        };
    }, [data, isYearView]);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    label: (ctx: any) => `${ctx.parsed.y} km`,
                },
            },
        },
        scales: {
            x: {
                ticks: { font: { size: 10 } },
                grid: { display: false },
            },
            y: {
                ticks: { font: { size: 10 } },
                grid: { color: 'rgba(0,0,0,0.05)' },
            },
        },
    };

    // --- Skeleton: matches the final layout's height exactly, so nothing jumps on load ---
    if (isLoading) {
        return (
            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4 animate-pulse">
                <div className="h-4 w-32 bg-border/60 rounded"></div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="bg-background border border-border/60 rounded-lg p-3 flex flex-col gap-2">
                            <div className="h-2.5 w-16 bg-border/60 rounded"></div>
                            <div className="h-4 w-12 bg-border/60 rounded"></div>
                        </div>
                    ))}
                </div>
                <div className="h-[220px] sm:h-[280px] w-full bg-background border border-border/60 rounded-lg"></div>
            </div>
        );
    }

    if (isError || !data) {
        return (
            <div className="bg-surface border border-border rounded-xl p-6 text-center text-danger text-sm shadow-sm">
                Failed to load trip analytics.
            </div>
        );
    }

    const { summary } = data;

    return (
        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <i className="fas fa-road text-primary"></i>
                Trip / Distance
            </h4>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="Total Km" value={`${summary.totalKmRun || 0} km`} icon="fa-route" />
                <StatCard label="Total Trips" value={summary.totalTrips || 0} icon="fa-flag-checkered" />
                <StatCard label="Avg Km / Trip" value={`${(summary.avgKmPerTrip || 0).toFixed(1)} km`} icon="fa-chart-simple" />
                <StatCard label="Max in a Day" value={`${summary.maxKmInADay || 0} km`} icon="fa-arrow-trend-up" />
            </div>

            {/* Chart — always shows date labels, even when every value is 0 */}
            <div className="h-[220px] sm:h-[280px] w-full">
                {chartData && <Bar data={chartData} options={chartOptions} />}
            </div>
        </div>
    );
}

const StatCard = ({ label, value, icon }: { label: string; value: string | number; icon: string }) => (
    <div className="bg-background border border-border/60 rounded-lg p-3 flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-muted text-[10px] font-semibold uppercase tracking-wide">
            <i className={`fas ${icon}`}></i>
            {label}
        </div>
        <p className="text-sm sm:text-base font-bold text-foreground">{value}</p>
    </div>
);