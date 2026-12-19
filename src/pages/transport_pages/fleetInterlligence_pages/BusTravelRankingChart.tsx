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
import {
    useGetBusTravelRanking,
    type IFleetIntelligenceParams,

} from '../../../api_services/transport_api/fleetIntelligenceApi';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface BusTravelRankingChartProps {
    params: IFleetIntelligenceParams;
    enabled?: boolean;
}

const CHART_COLORS = {
    gps: '#22c55e',       // green
    odometer: '#3b82f6',  // blue
};

export default function BusTravelRankingChart({ params, enabled = true }: BusTravelRankingChartProps) {
    const { data, isLoading, isError, error } = useGetBusTravelRanking(params, enabled);

    const rows = data?.data ?? [];

    const chartData = useMemo(() => {
        const labels = rows.map((r) => r.registrationNo || r.busNumber || r.busId);



        return {
            labels,

            datasets: [
                {
                    label: 'GPS Tracked Km',
                    data: rows.map((r) => r.totalTrackedKm),
                    backgroundColor: CHART_COLORS.gps,
                    borderRadius: 4,
                    barThickness: 22,
                },
                {
                    label: 'Odometer Km (manual)',
                    data: rows.map((r) => r.totalOdometerKm),
                    backgroundColor: CHART_COLORS.odometer,
                    borderRadius: 4,
                    barThickness: 22,
                },
            ],
        };
    }, [rows]);

    const chartOptions = useMemo(
        () => ({
            indexAxis: 'y' as const,
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' as const, labels: { font: { size: 11 } } },
                tooltip: {
                    callbacks: {
                        label: (ctx: { dataset: { label?: string }; parsed: { x: number | null } }) =>
                            `${ctx.dataset.label}: ${ctx.parsed.x ?? 0} km`,
                    },
                },
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { font: { size: 10 } },
                    grid: { color: 'rgba(148, 163, 184, 0.15)' },
                },
                y: {
                    ticks: { font: { size: 10 } },
                    grid: { display: false },
                },
            },
        }),
        []
    );

    // chart height grows with the number of buses so bars don't get squeezed
    // const chartHeight = Math.max(220, rows.length * 46);
    const chartHeight = Math.max(220, chartData.labels.length * 46);

    if (!enabled) {
        return (
            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm">
                <div className="h-48 w-full rounded-lg border border-dashed border-border"></div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4 animate-pulse">
                <div className="h-4 w-40 bg-border/60 rounded"></div>
                <div className="h-[260px] w-full bg-background border border-border/60 rounded-lg"></div>
            </div>
        );
    }

    if (isError || !data) {
        return (
            <div className="bg-surface border border-border rounded-xl p-6 text-center text-danger text-sm shadow-sm">
                {error instanceof Error ? error.message : 'Failed to load bus travel ranking.'}
            </div>
        );
    }

    return (
        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <i className="fas fa-ranking-star text-primary"></i>
                    Bus Travel Ranking
                </h4>
                <span className="text-[11px]  font-bold text-muted">{data.totalBuses} buses</span>
            </div>

            {rows.length === 0 ? (
                <div className="h-[220px] w-full flex flex-col items-center justify-center gap-2 text-center bg-background border border-border/60 rounded-lg">
                    <i className="fas fa-bus text-3xl text-muted/50"></i>
                    <p className="text-sm font-medium text-foreground">No buses found</p>
                </div>
            ) : (
                <div
                    className="w-full overflow-y-auto overflow-x-hidden rounded-lg "
                    style={{ maxHeight: 'min(70vh, 520px)' }}
                >
                    <div style={{ height: chartHeight }}>
                        <Bar data={chartData} options={chartOptions} />
                    </div>
                </div>
            )}
        </div>
    );
}