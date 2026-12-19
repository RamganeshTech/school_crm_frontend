import { useMemo } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title, Tooltip,
    Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { RangeType } from './BusAnalyticsMain';
import { useGetBusKmComparison } from '../../../../api_services/transport_api/dailyTripLogApi';


ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

(Tooltip.positioners as any).cursor = (_items: any[], eventPosition: { x: number; y: number }) => eventPosition;

interface BusKmComparisonChartProps {
    busId: string;
    rangeType: RangeType;
    dateParams: { rangeType: RangeType; startDate?: string; endDate?: string };
}

// Full day-by-day label list for the range, so dates always show even with zero data
function buildFallbackLabels(startDate: string, endDate: string): string[] {
    const labels: string[] = [];
    const cursor = new Date(startDate);
    const end = new Date(endDate);
    while (cursor <= end) {
        labels.push(cursor.toISOString().slice(0, 10));
        cursor.setDate(cursor.getDate() + 1);
    }
    return labels;
}

export default function BusKmComparisonChart({ busId, dateParams }: BusKmComparisonChartProps) {
    const { data, isLoading, isError } = useGetBusKmComparison(busId, dateParams);

    const chartData = useMemo(() => {
        if (!data) return null;

        const trend = data.chartData || [];

        const allLabels = data.range?.startDate && data.range?.endDate
            ? buildFallbackLabels(data.range.startDate, data.range.endDate)
            : trend.map((t: any) => t.date);

        const trackedMap = new Map(trend.map((t: any) => [t.date, t.trackedKm]));
        const odometerMap = new Map(trend.map((t: any) => [t.date, t.odometerKm]));

        return {
            labels: allLabels,
            datasets: [
                {
                    label: 'GPS Tracked Km',
                    data: allLabels.map((d: string) => trackedMap.get(d) ?? 0),
                    borderColor: 'rgb(99, 102, 241)',
                    backgroundColor: 'rgb(99, 102, 241)',
                    tension: 0.3,
                    fill: false,
                    pointRadius: 3,
                    borderWidth: 2,
                },
                {
                    label: 'Odometer Km (manual)',
                    data: allLabels.map((d: string) => odometerMap.get(d) ?? 0),
                    borderColor: 'rgb(244, 63, 94)',
                    backgroundColor: 'rgb(244, 63, 94)',
                    tension: 0.3,
                    fill: false,
                    pointRadius: 3,
                    borderWidth: 2,
                },
            ],
        };
    }, [data]);


    const chartOptions = useMemo(() => {
        const root = getComputedStyle(document.documentElement);
        const surface = root.getPropertyValue('--color-surface').trim() || '#ffffff';
        const border = root.getPropertyValue('--color-border').trim() || '#e5e7eb';
        const foreground = root.getPropertyValue('--color-foreground').trim() || '#0f172a';
        const muted = root.getPropertyValue('--color-muted').trim() || '#64748b';

        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index' as const,
                intersect: false,
            },
            plugins: {
                legend: { position: 'bottom' as const, labels: { font: { size: 11 } } },
                tooltip: {
                    enabled: true,
                    mode: 'index' as const,
                    intersect: false,
                    position: 'cursor' as any,
                    backgroundColor: surface,
                    titleColor: foreground,
                    bodyColor: foreground,
                    borderColor: border,
                    borderWidth: 1,
                    padding: 10,
                    boxPadding: 4,
                    cornerRadius: 8,
                    displayColors: true,
                    titleFont: { size: 12, weight: 'bold' as const },
                    bodyFont: { size: 12 },
                    bodySpacing: 4,
                    callbacks: {
                        title: (items: any) => items[0]?.label || '',
                        label: (ctx: any) => `${ctx.dataset.label}: ${ctx.parsed.y} km`,
                    },
                },
            },
            scales: {
                x: {
                    ticks: { font: { size: 10 }, color: muted },
                    grid: { display: false },
                    border: { display: false },
                },
                y: {
                    ticks: { font: { size: 10 }, color: muted },
                    grid: { color: 'rgba(148, 163, 184, 0.15)' },
                    border: { display: false },
                },
            },
        };
    }, []);

    if (isLoading) {
        return (
            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4 animate-pulse">
                <div className="h-4 w-40 bg-border/60 rounded"></div>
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
                Failed to load km comparison.
            </div>
        );
    }

    const { summary } = data;

    return (
        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <i className="fas fa-route text-primary"></i>
                GPS vs Odometer Km
            </h4>

            {/* <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="GPS Tracked Km" value={`${summary.totalTrackedKm || 0} km`} icon="fa-satellite-dish" />
                <StatCard label="Odometer Km" value={`${summary.totalOdometerKm || 0} km`} icon="fa-gauge" />
                <StatCard label="Days With Manual Entry" value={summary.daysWithManualEntry || 0} icon="fa-calendar-check" />
                <StatCard label="Total Daily Trip Logs" value={summary.totalLogs || 0} icon="fa-list" />
            </div> */}


            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="GPS Tracked Km" value={`${summary.totalTrackedKm || 0} km`} icon="fa-satellite-dish" color="indigo" />
                <StatCard label="Odometer Km" value={`${summary.totalOdometerKm || 0} km`} icon="fa-gauge" color="rose" />
                <StatCard label="Days With Manual Entry" value={summary.daysWithManualEntry || 0} icon="fa-calendar-check" color="amber" />
                <StatCard label="Total Daily Trip Logs" value={summary.totalLogs || 0} icon="fa-list" color="emerald" />
            </div>
            <div className="h-[220px] sm:h-[280px] w-full">
                {chartData && <Line data={chartData} options={chartOptions} />}
            </div>
        </div>
    );
}

// const StatCard = ({ label, value, icon }: { label: string; value: string | number; icon: string }) => (
//     <div className="bg-background border border-border/60 rounded-lg p-3 flex flex-col gap-1">
//         <div className="flex items-center gap-1.5 text-muted text-[10px] font-semibold uppercase tracking-wide">
//             <i className={`fas ${icon}`}></i>
//             {label}
//         </div>
//         <p className="text-sm sm:text-base font-bold text-foreground">{value}</p>
//     </div>
// );


const colorMap = {
    indigo: { bg: 'bg-indigo-50', icon: 'text-indigo-600', bar: 'bg-indigo-500', ring: 'group-hover:ring-indigo-200' },
    rose: { bg: 'bg-rose-50', icon: 'text-rose-600', bar: 'bg-rose-500', ring: 'group-hover:ring-rose-200' },
    amber: { bg: 'bg-amber-50', icon: 'text-amber-600', bar: 'bg-amber-500', ring: 'group-hover:ring-amber-200' },
    emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', bar: 'bg-emerald-500', ring: 'group-hover:ring-emerald-200' },
};

const StatCard = ({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: keyof typeof colorMap }) => {
    const c = colorMap[color];
    return (
        <div className={`group relative overflow-hidden bg-surface border border-border/60 rounded-xl p-3.5 flex flex-col gap-2 shadow-sm hover:shadow-md ring-1 ring-transparent ${c.ring} transition-all duration-200`}>
            <span className={`absolute top-0 left-0 h-1 w-full ${c.bar}`}></span>
            <div className="flex items-center justify-between">
                <span className="text-muted text-[10px] font-semibold uppercase tracking-wide">{label}</span>
                <span className={`h-7 w-7 rounded-lg ${c.bg} flex items-center justify-center`}>
                    <i className={`fas ${icon} ${c.icon} text-xs`}></i>
                </span>
            </div>
            <p className="text-lg font-bold text-foreground tracking-tight">{value}</p>
        </div>
    );
};