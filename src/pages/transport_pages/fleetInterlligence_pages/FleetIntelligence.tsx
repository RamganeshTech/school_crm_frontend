import { useMemo, useState } from "react";
// NOTE: adjust to wherever schoolId actually comes from in this project —
// assumed to live on the same auth hook used for currentRole elsewhere.
import type { DateRangeType, IFleetIntelligenceParams } from "../../../api_services/transport_api/fleetIntelligenceApi";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import FleetKpis from "./FleetKpis";
import KmDiscrepancyChart from "./KmDiscrepancyChart";
import { useAuthData } from "../../../hooks/useAuthData";
import FleetIntelligenceWatchlist from "./FleetIntelligenceWatchlist";

const RANGE_OPTIONS: { value: DateRangeType; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
    { value: "year", label: "Year" },
    { value: "custom", label: "Custom" },
];

export default function FleetIntelligence() {
    const { schoolId } = useAuthData();

    const [rangeType, setRangeType] = useState<DateRangeType>("month");
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");

    const isCustomIncomplete = rangeType === "custom" && (!customStart || !customEnd);

    const params: IFleetIntelligenceParams = useMemo(
        () => ({
            schoolId: schoolId ?? "",
            rangeType,
            ...(rangeType === "custom" ? { startDate: customStart, endDate: customEnd } : {}),
        }),
        [schoolId, rangeType, customStart, customEnd]
    );

    return (
        <div className="w-full max-w-full px-4 pb-16 sm:px-6">
            {/* Header */}
            <header className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="flex items-center gap-3 text-2xl font-semibold text-foreground">
                        <i className="fas fa-chart-pie text-primary"></i>
                        Fleet Intelligence
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                        GPS distance, trips logged and odometer reconciliation for this school.
                    </p>
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    {RANGE_OPTIONS.map((opt) => (
                        <Button
                            key={opt.value}
                            variant={rangeType === opt.value ? undefined : "outline"}
                            onClick={() => setRangeType(opt.value)}
                            className="cursor-pointer whitespace-nowrap"
                        >
                            {opt.label}
                        </Button>
                    ))}
                </div>
            </header>

            {/* Custom range pickers */}
            {rangeType === "custom" && (
                <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-end">
                    <Input
                        label="Start date"
                        type="date"
                        value={customStart}
                        // onChange={(v) => setCustomStart(v)}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomStart(e.target.value)}

                    />
                    <Input
                        label="End date"
                        type="date"
                        value={customEnd}
                        // onChange={(v) => setCustomEnd(v)}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomEnd(e.target.value)}

                    />
                </div>
            )}

            {isCustomIncomplete && (
                <div className="mb-5 w-full rounded-xl border border-warning/40 bg-warning/10 p-3 text-center text-sm text-foreground">
                    Pick both a start and end date to load fleet intelligence for this custom range.
                </div>
            )}

            <div className="flex w-full flex-col gap-5">
                <FleetKpis params={params} enabled={!isCustomIncomplete} />

                {/* <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <KmDiscrepancyChart params={params} enabled={!isCustomIncomplete} />
                    <KmDiscrepancyChart params={params} enabled={!isCustomIncomplete} />
                    <KmDiscrepancyChart params={params} enabled={!isCustomIncomplete} />
                </div> */}

                <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <KmDiscrepancyChart params={params} enabled={!isCustomIncomplete} />

                    {[
                        { title: "Fuel efficiency trends", icon: "fas fa-gas-pump" },
                        { title: "Route adherence breakdown", icon: "fas fa-map-location-dot" },
                    ].map((c) => (
                        <div
                            key={c.title}
                            className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-5 text-center shadow-sm sm:p-6"
                        >
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
                                <i className={`${c.icon} text-xl text-muted`}></i>
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-foreground">{c.title}</p>
                                <span className="mt-1 inline-block rounded-full bg-primary-soft/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                                    Coming soon
                                </span>
                            </div>
                        </div>
                    ))}
                </div>

                <FleetIntelligenceWatchlist params={params} enabled={!isCustomIncomplete} />
            </div>

        </div>
    );
}