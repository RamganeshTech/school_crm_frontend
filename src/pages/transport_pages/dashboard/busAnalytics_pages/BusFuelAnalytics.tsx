import { useMemo } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { RangeType } from './BusAnalyticsMain';
import { useGetBusFuelAnalytics } from '../../../../api_services/transport_api/fuelLogApi';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

interface BusFuelAnalyticsProps {
    busId: string;
    rangeType: RangeType;
    dateParams: { rangeType: RangeType; startDate?: string; endDate?: string };
}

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

export default function BusFuelAnalytics({ busId, rangeType, dateParams }: BusFuelAnalyticsProps) {
    const { data, isLoading, isError } = useGetBusFuelAnalytics(busId, dateParams);

    const isYearView = rangeType === 'year';

    const chartData = useMemo(() => {
        if (!data) return null;

        const trend = isYearView ? data.monthlyTrend : data.dailyTrend;

        const allLabels = data.range?.startDate && data.range?.endDate
            ? buildFallbackLabels(data.range.startDate, data.range.endDate, isYearView)
            : (trend || []).map((t: any) => (isYearView ? t.month : t.date));

        const spendMap = new Map(
            (trend || []).map((t: any) => [isYearView ? t.month : t.date, t.totalAmountSpent])
        );
        const quantityMap = new Map(
            (trend || []).map((t: any) => [isYearView ? t.month : t.date, t.totalFuelQuantity])
        );

        const spendValues = allLabels.map((label: any) => spendMap.get(label) || 0);
        const quantityValues = allLabels.map((label: any) => quantityMap.get(label) || 0);

        return {
            labels: allLabels,
            datasets: [
                {
                    label: 'Amount Spent (₹)',
                    data: spendValues,
                    borderColor: 'rgba(249, 115, 22, 1)',
                    backgroundColor: 'transparent',
                    fill: false,
                    tension: 0.3,
                    borderWidth: 2,
                    pointRadius: 3,
                    pointStyle: 'circle',
                    pointHoverRadius: 5,
                    yAxisID: 'y',
                    order: 2,
                },
                {
                    label: 'Fuel Quantity (L)',
                    data: quantityValues,
                    borderColor: 'rgba(34, 197, 94, 1)',
                    backgroundColor: 'transparent',
                    fill: false,
                    tension: 0.3,
                    borderWidth: 2,
                    borderDash: [6, 4],
                    pointRadius: 4,
                    pointStyle: 'triangle',
                    pointHoverRadius: 6,
                    yAxisID: 'y1',
                    order: 1,
                },
            ],
        };
    }, [data, isYearView]);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index' as const, intersect: false },
        plugins: {
            legend: { display: true, labels: { font: { size: 10 }, boxWidth: 10 } },
            tooltip: {},
        },
        scales: {
            x: {
                ticks: { font: { size: 10 } },
                grid: { display: false },
            },
            y: {
                position: 'left' as const,
                beginAtZero: true,
                min: 0,
                ticks: { font: { size: 10 } },
                grid: { color: 'rgba(0,0,0,0.05)' },
                title: { display: true, text: '₹', font: { size: 10 } },
            },
            y1: {
                position: 'right' as const,
                beginAtZero: true,
                min: 0,
                ticks: { font: { size: 10 } },
                grid: { display: false },
                title: { display: true, text: 'Litres', font: { size: 10 } },
            },
        },
    };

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
                Failed to load fuel analytics.
            </div>
        );
    }

    const { summary } = data;

    return (
        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <i className="fas fa-gas-pump text-primary"></i>
                Fuel Consumption
            </h4>

            {/* Summary Cards */}
            {/* <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="Total Spent" value={`₹${summary.totalAmountSpent || 0}`} icon="fa-indian-rupee-sign" />
                <StatCard label="Total Fuel" value={`${summary.totalFuelQuantity || 0} L`} icon="fa-droplet" />
                <StatCard label="Fill-Ups" value={summary.totalFillUps || 0} icon="fa-gas-pump" />
                <StatCard
                    label="Mileage"
                    value={summary.mileageKmPerLitre ? `${summary.mileageKmPerLitre} km/L` : 'N/A'}
                    icon="fa-gauge-high"
                />
            </div> */}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard label="Total Spent" value={`₹${summary.totalAmountSpent || 0}`} icon="fa-indian-rupee-sign" color="emerald" />
                <StatCard label="Total Fuel" value={`${summary.totalFuelQuantity || 0} L`} icon="fa-droplet" color="sky" />
                <StatCard label="Fill-Ups" value={summary.totalFillUps || 0} icon="fa-gas-pump" color="amber" />
                <StatCard
                    label="Mileage"
                    value={summary.mileageKmPerLitre ? `${summary.mileageKmPerLitre} km/L` : 'N/A'}
                    icon="fa-gauge-high"
                    color="indigo"
                />
            </div>

            {/* Chart */}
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
    emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', bar: 'bg-emerald-500', ring: 'group-hover:ring-emerald-200' },
    sky: { bg: 'bg-sky-50', icon: 'text-sky-600', bar: 'bg-sky-500', ring: 'group-hover:ring-sky-200' },
    amber: { bg: 'bg-amber-50', icon: 'text-amber-600', bar: 'bg-amber-500', ring: 'group-hover:ring-amber-200' },
    indigo: { bg: 'bg-indigo-50', icon: 'text-indigo-600', bar: 'bg-indigo-500', ring: 'group-hover:ring-indigo-200' },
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