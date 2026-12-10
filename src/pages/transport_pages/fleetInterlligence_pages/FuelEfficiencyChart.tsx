import { Bar } from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Tooltip,
    Legend,
} from "chart.js";
import { useGetFuelEfficiency, type IFuelEfficiencyParams } from "../../../api_services/transport_api/fleetIntelligenceApi";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface FuelEfficiencyChartProps {
    params: IFuelEfficiencyParams;
    enabled?: boolean;
}

export default function FuelEfficiencyChart({ params, enabled = true }: FuelEfficiencyChartProps) {
    const { data, isLoading, isError, error } = useGetFuelEfficiency(params, enabled);
    // const rows = data?.data ?? [];

    const rows = data?.data?.length
        ? data.data
        : [
            { busId: "1", busNumber: "Bus-001", registrationNo: "TN-BQ-2025", kmplGps: 5.0, kmplOdometer: 5.2, flagged: false },
            { busId: "2", busNumber: "bus 3", registrationNo: "TN-BQ-2026", kmplGps: 4.2, kmplOdometer: 5.0, flagged: true },
            { busId: "3", busNumber: "bus 4", registrationNo: "TN-BQ-2027", kmplGps: 5.3, kmplOdometer: 5.4, flagged: false },
        ];

    const labels = rows.map((r) => r.registrationNo ?? r.busNumber ?? "—");
    const chartData = {
        labels,
        // datasets: [
        //     {
        //         label: "GPS km/L",
        //         data: rows.map((r) => r.kmplGps),
        //         backgroundColor: rows.map((r) => (r.flagged ? "#E11D48" : "#4F46E5")),
        //         borderRadius: 6,
        //     },
        //     {
        //         label: "Odometer km/L (baseline)",
        //         data: rows.map((r) => r.kmplOdometer),
        //         backgroundColor: "#C7D2FE",
        //         borderRadius: 6,
        //     },
        // ],
        datasets: [
            {
                label: "GPS km/L",
                data: rows.map((r) => r.kmplGps),
                backgroundColor: "#4F46E5",
                borderRadius: 6,
            },
            {
                label: "Odometer km/L (baseline)",
                data: rows.map((r) => r.kmplOdometer),
                backgroundColor: "#10B981",
                borderRadius: 6,
            },
        ],
    };
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: "bottom" as const, labels: { boxWidth: 10, font: { size: 11 } } },
            tooltip: { callbacks: { label: (ctx: any) => `${ctx.dataset.label}: ${ctx.raw ?? "—"} km/L` } },
        },
        scales: {
            y: { beginAtZero: true, title: { display: true, text: "km/L" } },
            x: { ticks: { autoSkip: false, maxRotation: 45, minRotation: 0 } },
        },
    };

    return (
        // <div className="flex w-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex h-full w-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
            <div className="mb-1 flex items-center gap-2">
                <i className="fas fa-gas-pump text-primary"></i>
                <h2 className="text-sm font-semibold text-foreground">Fuel efficiency · fill-to-fill km/L vs baseline</h2>
            </div>
            <p className="mb-4 text-xs font-medium text-muted">
                GPS km between two full-tank fills ÷ litres in the second fill. Red bars = beyond threshold.
            </p>

            {!enabled ? (
                <div className="relative h-56 w-full overflow-hidden rounded-xl border border-dashed border-border">
                    <style>{`@keyframes fuelChartShimmer { 100% { transform: translateX(100%); } }`}</style>
                    <div
                        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-border-soft to-transparent"
                        style={{ animation: "fuelChartShimmer 1.5s infinite" }}
                    />
                </div>
            ) : isLoading ? (
                <div className="flex h-56 w-full animate-pulse items-end gap-2 rounded-xl bg-sub-header p-4">
                    {[40, 65, 50, 80, 35, 60].map((h, i) => (
                        <div key={i} className="flex-1 rounded-t-md bg-border-soft" style={{ height: `${h}%` }} />
                    ))}
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger/10">
                        <i className="fas fa-triangle-exclamation text-xl text-danger"></i>
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-danger">Couldn&apos;t load fuel efficiency</p>
                        {error instanceof Error && <p className="mt-1 text-xs text-muted">{error.message}</p>}
                    </div>
                </div>
            ) : rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
                        <i className="fas fa-gas-pump text-xl text-muted"></i>
                    </div>
                    <p className="text-sm font-medium text-muted">No fuel data for this range.</p>
                </div>
            ) : (
                <div className="h-56 w-full sm:h-64">
                    <Bar data={chartData} options={options} />
                </div>
            )}
        </div>
    );
}