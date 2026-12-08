import {
    useGetFleetKpis,
    type IFleetIntelligenceParams,
} from "../../../api_services/transport_api/fleetIntelligenceApi";

const KPI_META = [
    { key: "totalGpsKm", label: "GPS distance", icon: "fas fa-route", unit: "km", iconBg: "bg-blue-100", iconColor: "text-blue-600" },
    { key: "tripsLogged", label: "Trips logged", icon: "fas fa-list-check", unit: "", iconBg: "bg-amber-100", iconColor: "text-amber-600" },
    { key: "avgKmPerTrip", label: "Avg km / trip", icon: "fas fa-gauge-high", unit: "km", iconBg: "bg-emerald-100", iconColor: "text-emerald-600" },
] as const;

interface FleetKpisProps {
    params: IFleetIntelligenceParams;
    enabled?: boolean;
}
export default function FleetKpis({ params, enabled = true }: FleetKpisProps) {
    const { data, isLoading, isError, error } = useGetFleetKpis(params, enabled);

    if (!enabled) {
        return (
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
                <style>{`
                    @keyframes kpiShimmer {
                        100% { transform: translateX(100%); }
                    }
                `}</style>
                {KPI_META.map((k) => (
                    <div
                        key={k.key}
                        className="relative h-24 w-full overflow-hidden rounded-2xl border border-dashed border-border bg-surface"
                    >
                        <div
                            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-border-soft to-transparent"
                            style={{ animation: "kpiShimmer 1.5s infinite" }}
                        />
                    </div>
                ))}
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
                {KPI_META.map((k) => (
                    <div key={k.key} className="h-24 w-full animate-pulse rounded-2xl border border-border bg-surface" />
                ))}
            </div>
        );
    }

    if (isError) {
        return (
            <div className="w-full rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
                Couldn&apos;t load fleet KPIs{error instanceof Error ? `: ${error.message}` : "."}
            </div>
        );
    }

    if (!data?.data) {
        return null;
    }

    const kpis = data.data;

    return (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
             {KPI_META.map((k) => (
                <div
                    key={k.key}
                    className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm"
                >
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg ${k.iconBg} ${k.iconColor}`}>
                        <i className={k.icon}></i>
                    </div>
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted">{k.label}</p>
                        <p className="text-2xl font-bold text-foreground">
                            {kpis[k.key].toLocaleString("en-IN")}
                            {k.unit && <span className="ml-1 text-sm font-normal text-muted">{k.unit}</span>}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}