import { useEffect, useRef, useState } from "react";
import { TableContainer, THead, Th, TBody, Tr, Td } from "../../../shared/ui/TableLayout";
import {
    useGenerateFleetReport,
    useGetAllFleetReports,
    useGetFleetReportById,
    useGetLatestFleetReport,
    type IFleetReport,
} from "../../../api_services/transport_api/aiFleetReportApi";
import type { DateRangeType } from "../../../api_services/transport_api/fleetIntelligenceApi";
import { Button } from "../../../shared/ui/Button";
import { SearchSelect } from "../../../shared/ui/SearchSelect";
import { Badge } from "../../../shared/ui/Badge";


const RANGE_OPTIONS: { value: DateRangeType; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "This week" },
    { value: "month", label: "This month" },
    { value: "year", label: "This year" },
];

function fmtDate(d?: string) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtDateTime(d?: string) {
    if (!d) return "—";
    return new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function riskBadge(risk: number) {
    if (risk >= 70) return "bg-danger/10 text-danger";
    if (risk >= 40) return "bg-warning/10 text-warning";
    return "bg-success/10 text-success";
}
function getErrorMessage(error: unknown, fallback: string) {
    const anyErr = error as any;
    return anyErr?.response?.data?.message || anyErr?.message || fallback;
}


// const reportData: IFleetReport = {
//     _id: "report_001",
//     schoolId: "school_001",
//     rangeType: "week",
//     startDate: "2026-12-02T00:00:00.000Z",
//     endDate: "2026-12-08T23:59:59.000Z",
//     generatedAt: "2026-12-09T07:00:00.000Z",
//     generatedBy: "scheduled",
//     sources: { trips: 58, fuelLogs: 9, gpsPings: 41260, openQuestions: 3 },
//     headline: {
//         totalGpsKm: 1284,
//         totalTrips: 58,
//         totalDriverEnteredKm: 1349,
//         comparisonSampleTrips: 58,
//         discrepancyPct: 5.1,
//         routeAdherencePct: 91,
//         anomalies: { total: 9, open: 3, resolved: 6, escalated: 1 },
//     },
//     watchlistTop: [
//         { busId: "b1", busNumber: "Bus No 1001", registrationNo: "Bus No 1001", driverNames: "Karthik V", trips: 6, kmplGps: 6.4, kmplOdometer: 8.1, gapPct: 21, flagged: true, risk: 92 },
//         { busId: "b2", busNumber: "bus 3", registrationNo: "TN-BQ-2026", driverNames: "Murugan S", trips: 11, kmplGps: 4.2, kmplOdometer: 5.0, gapPct: 16, flagged: true, risk: 46 },
//         { busId: "b3", busNumber: "Bus-001", registrationNo: "TN-BQ-2025", driverNames: "Anbu T / Ramesh K", trips: 12, kmplGps: 5.0, kmplOdometer: 5.2, gapPct: 4, flagged: false, risk: 12 },
//     ],
//     fuelTable: [
//         { busId: "b1", registrationNo: "Bus No 1001", kmplActual: 6.4, kmplBaseline: 8.1, gapPct: 21 },
//         { busId: "b2", registrationNo: "TN-BQ-2026", kmplActual: 4.2, kmplBaseline: 5.0, gapPct: 16 },
//         { busId: "b3", registrationNo: "TN-BQ-2025", kmplActual: 5.0, kmplBaseline: 5.2, gapPct: 4 },
//     ],
//     learnedRules: [
//         { ruleId: "r1", description: "Saturday Guindy + City combination → deliberate route combination", hits: 3, createdInRange: false },
//         { ruleId: "r2", description: "Indian Oil, Guindy pump visit + same-day fuel log → fuel, no question", hits: 11, createdInRange: false },
//     ],
//     narrative: {
//         headline: "1,284 GPS km across 58 trips this week. Driver-entered km was 1,349, which is 5.1% higher than GPS. Route adherence 91% against a 92% target.",
//         attention: "Bus No 1001 (Karthik V): trip started from a personal phone while marked on leave; bus tracker stayed at the depot. Misuse score 92, awaiting Correspondent's answer.\nbus 3 (Murugan S): fuel efficiency 4.2 km/L vs baseline 5.0 — a 16% drop, with two open-trip breaks this week.",
//         fuelNarrative: "Fleet km/L this week: 5.6. bus 3 is the clear outlier at 4.2 km/L against its own 5.0 baseline.",
//         attendance: "Ramesh K: on leave 5 days, but 1 trip started from his phone. Anbu T (relief) covered 11 trips, all correctly attributed to him.",
//         serviceFuel: "3 workshop visits, all auto-tagged. 7 pump visits, 6 matched to fuel logs, 1 fuel log with no matching pump visit.",
//         learned: "2 answers converted to rules this week. Saturday Guindy + City combination is now auto-classified.",
//         recommendations: [
//             "Answer the 3 open high/medium questions within 24 h.",
//             "Fit hardware trackers on phone-only buses.",
//             "Review the meal-halt geofence near the school — most breaks happen there.",
//         ],
//     },
//     aiGenerated: true,
//     createdAt: "2026-12-09T07:00:00.000Z",
//     updatedAt: "2026-12-09T07:00:00.000Z",
// };

export default function AiFleetReport() {
    const [rangeType, setRangeType] = useState<DateRangeType>("week");
    const [viewingId, setViewingId] = useState<string | null>(null); // null = show latest

    const [historyOpen, setHistoryOpen] = useState(false);
    const historyRef = useRef<HTMLDivElement>(null);


    const filters = { rangeType };
    const latestQuery = useGetLatestFleetReport(filters);
    const byIdQuery = useGetFleetReportById(viewingId ?? "");
    const historyQuery = useGetAllFleetReports(filters);
    const generateMutation = useGenerateFleetReport();

    const activeQuery = viewingId ? byIdQuery : latestQuery;
    const report: IFleetReport | undefined = activeQuery.data as IFleetReport | undefined;
    // const report: IFleetReport | undefined = reportData as IFleetReport | undefined;

    const isLoading = activeQuery.isLoading;
    const isError = activeQuery.isError;
    const errorMsg = getErrorMessage(activeQuery.error, "Failed to load report");
    const noReportYet = isError && /no fleet report/i.test(errorMsg);



    const history = historyQuery.data ?? [];
    const viewingReport = viewingId ? history.find((h) => h._id === viewingId) : null;

    useEffect(() => {
        function onClickOutside(e: MouseEvent) {
            if (historyRef.current && !historyRef.current.contains(e.target as Node)) {
                setHistoryOpen(false);
            }
        }
        if (historyOpen) document.addEventListener("mousedown", onClickOutside);
        return () => document.removeEventListener("mousedown", onClickOutside);
    }, [historyOpen]);

    const handleRangeChange = (val: DateRangeType) => {
        setRangeType(val);
        setViewingId(null);
    };

    const handleGenerate = async () => {
        setViewingId(null);
        await generateMutation.mutateAsync({ rangeType });
        latestQuery.refetch();
        historyQuery.refetch();
    };

    const handlePrint = () => window.print();

    const SECTION_STYLE = {
        primary: { bg: "bg-primary-soft/15", chip: "bg-primary text-white" },
        danger: { bg: "bg-danger/5", chip: "bg-danger text-white" },
        warning: { bg: "bg-warning/5", chip: "bg-warning text-white" },
        success: { bg: "bg-success/5", chip: "bg-success text-white" },
    } as const;

    return (
        <div className="mx-auto w-full max-w-full px-4 pb-10 sm:px-6">
            <style>{`
                @media print {
                    body * { visibility: hidden; }
                    #fleet-report-print, #fleet-report-print * { visibility: visible; }
                    #fleet-report-print { position: absolute; left: 0; top: 0; width: 100%; }
                    .no-print { display: none !important; }
                    .avoid-break { break-inside: avoid; page-break-inside: avoid; }
                    @page { margin: 14mm; }
                }
            `}</style>

            <header className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="flex items-center gap-3 text-2xl font-bold text-foreground">
                        <i className="fas fa-brain text-primary"></i>
                        AI Fleet Report
                    </h1>
                    {/* <p className="mt-1 text-sm font-medium text-muted">
                        Combines Driver, Bus, Route, Trip Log, Fuel Log and GPS data
                        <strong>
                            {report ? ` · ${fmtDate(report.startDate)} – ${fmtDate(report.endDate)}` : ""}
                        </strong>
                    </p> */}

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-muted">
                            Combines Driver, Bus, Route, Trip Log, Fuel Log and GPS data
                        </p>
                        {report && (
                            <Badge variant="primary" icon="fas fa-calendar-days">
                                {fmtDate(report.startDate)} – {fmtDate(report.endDate)}
                            </Badge>
                        )}
                    </div>
                </div>

                <div className="no-print flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                    <div className="w-full sm:w-44">
                        <SearchSelect
                            options={RANGE_OPTIONS}
                            value={rangeType}
                            onChange={(option) => handleRangeChange(option.value as DateRangeType)}
                            placeholder="Select range"
                            isClearable={false}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:relative sm:flex sm:w-auto" ref={historyRef}>
                        <Button
                            variant="outline"
                            leftIcon="fas fa-rotate"
                            onClick={handleGenerate}
                            isLoading={generateMutation.isPending}
                            className="whitespace-nowrap"
                        >
                            Generate
                        </Button>
                        <Button
                            leftIcon="fas fa-print"
                            onClick={handlePrint}
                            disabled={!report}
                            className="whitespace-nowrap"
                        >
                            Export PDF
                        </Button>

                        <Button
                            variant="outline"
                            leftIcon="fas fa-clock-rotate-left"
                            onClick={() => setHistoryOpen((o) => !o)}
                            className="whitespace-nowrap"
                        >
                            History
                            {history.length > 0 && (
                                <span className="ml-1.5 rounded-full bg-primary-soft/40 px-1.5 text-[10px] font-bold text-primary">
                                    {history.length}
                                </span>
                            )}
                        </Button>

                        {historyOpen && (
                            <div className="absolute left-0 right-0 top-full z-20 mt-2 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg sm:left-auto sm:w-80 sm:max-w-[calc(100vw-2rem)]">
                                <div className="border-b border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
                                    Past reports
                                </div>
                                <div className="max-h-80 overflow-y-auto">
                                    {history.length === 0 ? (
                                        <p className="px-4 py-6 text-center text-sm text-muted">No past reports for this range.</p>
                                    ) : (
                                        history.map((h) => (
                                            <button
                                                key={h._id}
                                                onClick={() => { setViewingId(h._id); setHistoryOpen(false); }}
                                                className={`flex w-full cursor-pointer items-center justify-between gap-2 border-b border-border/50 px-4 py-2.5 text-left text-sm last:border-0 ${viewingId === h._id ? "bg-primary-soft/20" : "hover:bg-sub-header"
                                                    }`}
                                            >
                                                <span className="font-medium text-foreground">{fmtDate(h.startDate)} – {fmtDate(h.endDate)}</span>
                                                <span className="shrink-0 text-xs text-muted">{fmtDateTime(h.generatedAt)}</span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {viewingId && (
                <div className="no-print mb-4 flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary-soft/15 px-4 py-2.5 text-sm">
                    <span className="text-primary">
                        <i className="fas fa-clock-rotate-left mr-2"></i>
                        Viewing an earlier report{viewingReport ? ` · ${fmtDate(viewingReport.startDate)} – ${fmtDate(viewingReport.endDate)}` : ""}
                    </span>
                    {/* <button onClick={() => setViewingId(null)} className="font-semibold curs text-primary underline">
                        Back to latest
                    </button> */}

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setViewingId(null)}
                    >
                        Back to latest
                    </Button>
                </div>
            )}

            {isLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-24">
                    <i className="fas fa-spinner fa-spin text-xl text-primary"></i>
                    <p className="text-sm font-medium text-muted">Loading report…</p>
                </div>
            ) : noReportYet ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface py-24 text-center">
                    <i className="fas fa-file-circle-question text-2xl text-muted"></i>
                    <p className="text-sm font-semibold text-foreground">No report yet for this range</p>
                    <Button leftIcon="fas fa-wand-magic-sparkles" onClick={handleGenerate} isLoading={generateMutation.isPending}>
                        Generate report
                    </Button>
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
                    <i className="fas fa-triangle-exclamation text-xl text-danger"></i>
                    <p className="text-sm font-semibold text-danger">Couldn&apos;t load report</p>
                    <p className="text-xs text-muted">{errorMsg}</p>
                </div>
            ) : !report ? null : (
                <div id="fleet-report-print" className="flex flex-col gap-5">
                    {/* meta strip */}
                    <div className="avoid-break flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="rounded-full bg-sub-header px-2.5 py-1 font-medium">
                            Generated {fmtDateTime(report.generatedAt)}
                        </span>
                        <span className="rounded-full bg-sub-header px-2.5 py-1 font-medium capitalize">
                            {report.generatedBy}
                        </span>
                        {report.aiGenerated && (
                            <span className="rounded-full bg-primary-soft/30 px-2.5 py-1 font-semibold text-primary">
                                AI generated
                            </span>
                        )}
                        <span className="rounded-full bg-sub-header px-2.5 py-1 font-medium">
                            {report.sources.trips} trips · {report.sources.fuelLogs} fuel logs · {report.sources.gpsPings} pings · {report.sources.openQuestions} open questions
                        </span>
                    </div>

                    {/* headline KPIs */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[
                            ["GPS distance", `${report.headline.totalGpsKm.toLocaleString("en-IN")} km`, "fa-route"],
                            ["Trips logged", report.headline.totalTrips, "fa-bus"],
                            ["Km discrepancy", report.headline.discrepancyPct != null ? `${report.headline.discrepancyPct}%` : "—", "fa-road"],
                            ["Route adherence", report.headline.routeAdherencePct != null ? `${report.headline.routeAdherencePct}%` : "—", "fa-map-location-dot"],
                        ].map(([label, val, icon]) => (
                            <div key={label as string} className="avoid-break rounded-2xl border border-border bg-surface p-4">
                                <div className="mb-1 flex items-center gap-2 text-xs font-medium text-muted">
                                    <i className={`fas ${icon} text-primary`}></i>{label}
                                </div>
                                <p className="text-xl font-bold text-foreground">{val}</p>
                            </div>
                        ))}
                    </div>

                    <div className="avoid-break flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="rounded-full bg-sub-header px-3 py-1.5">Anomalies {report.headline.anomalies.total}</span>
                        <span className="rounded-full bg-success/10 px-3 py-1.5 text-success">Resolved {report.headline.anomalies.resolved}</span>
                        <span className="rounded-full bg-warning/10 px-3 py-1.5 text-warning">Open {report.headline.anomalies.open}</span>
                        <span className="rounded-full bg-danger/10 px-3 py-1.5 text-danger">Escalated {report.headline.anomalies.escalated}</span>
                    </div>

                    {/* narrative */}
                    {/* {[
                        ["Headline", report.narrative.headline, "fa-newspaper"],
                        ["Needs your attention", report.narrative.attention, "fa-triangle-exclamation"],
                        ["Fuel efficiency", report.narrative.fuelNarrative, "fa-gas-pump"],
                        ["Driver attendance vs trips driven", report.narrative.attendance, "fa-id-card"],
                        ["Service and fuel visits", report.narrative.serviceFuel, "fa-screwdriver-wrench"],
                        ["What the system learned", report.narrative.learned, "fa-graduation-cap"],
                    ].map(([title, text, icon]) => (
                        <div key={title as string} className="avoid-break rounded-2xl border border-border bg-surface p-5">
                            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                                <i className={`fas ${icon} text-primary`}></i>{title}
                            </h3>
                            <p className="whitespace-pre-line text-sm text-ink2">{text}</p>
                        </div>
                    ))}

                    {report.narrative.recommendations?.length > 0 && (
                        <div className="avoid-break rounded-2xl border border-border bg-surface p-5">
                            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                                <i className="fas fa-list-check text-primary"></i>Recommended actions
                            </h3>
                            <ul className="list-disc space-y-1 pl-5 text-sm text-ink2">
                                {report.narrative.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                            </ul>
                        </div>
                    )} */}



                    {([
                        ["Headline", report.narrative.headline, "fa-newspaper", "primary"],
                        ["Needs your attention", report.narrative.attention, "fa-triangle-exclamation", "danger"],
                        ["Fuel efficiency", report.narrative.fuelNarrative, "fa-gas-pump", "warning"],
                        ["Driver attendance vs trips driven", report.narrative.attendance, "fa-id-card", "success"],
                        ["Service and fuel visits", report.narrative.serviceFuel, "fa-screwdriver-wrench", "primary"],
                        ["What the system learned", report.narrative.learned, "fa-graduation-cap", "success"],
                    ] as const).map(([title, text, icon, color]) => (
                        <div key={title} className={`avoid-break rounded-2xl border border-border p-5 ${SECTION_STYLE[color].bg}`}>
                            <div className="mb-3 flex items-center gap-3">
                                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${SECTION_STYLE[color].chip}`}>
                                    <i className={`fas ${icon} text-sm`}></i>
                                </span>
                                <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                            </div>
                            <p className="whitespace-pre-line text-sm leading-relaxed text-ink2">{text}</p>
                        </div>
                    ))}

                    {report.narrative.recommendations?.length > 0 && (
                        <div className="avoid-break rounded-2xl border border-border bg-primary-soft/15 p-5">
                            <div className="mb-3 flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                                    <i className="fas fa-list-check text-sm"></i>
                                </span>
                                <h3 className="text-sm font-semibold text-foreground">Recommended actions</h3>
                            </div>
                            <ul className="space-y-2.5">
                                {report.narrative.recommendations.map((r, i) => (
                                    <li key={i} className="flex items-start gap-3 text-sm text-ink2">
                                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                                            {i + 1}
                                        </span>
                                        <span className="leading-relaxed">{r}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}


                    {/* watchlist */}
                    {/* watchlist */}
                    <div className="avoid-break">
                        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                            <i className="fas fa-flag text-primary"></i>Watchlist (top risk)
                        </h3>
                        <TableContainer>
                            <THead>
                                <tr><Th>Bus / Driver</Th><Th>Trips</Th><Th>Km/L (base)</Th><Th>Risk</Th></tr>
                            </THead>
                            <TBody>
                                {report.watchlistTop.length === 0 ? (
                                    <Tr>
                                        <Td colSpan={4} className="py-8 text-center text-sm text-muted">
                                            <i className="fas fa-circle-check mr-2 text-success"></i>
                                            No flagged buses or drivers this period.
                                        </Td>
                                    </Tr>
                                ) : (
                                    report.watchlistTop.map((row) => (
                                        <Tr key={row.busId}>
                                            <Td>
                                                <div className="font-semibold text-foreground">{row.busNumber ?? row.registrationNo ?? "—"}</div>
                                                <div className="text-xs text-muted">{row.driverNames}</div>
                                            </Td>
                                            <Td>{row.trips}</Td>
                                            <Td>
                                                <span className={row.flagged ? "font-semibold text-danger" : "font-semibold text-foreground"}>
                                                    {row.kmplGps ?? "—"}
                                                </span>
                                                {row.kmplOdometer != null && <span className="ml-1 text-xs text-muted">({row.kmplOdometer})</span>}
                                            </Td>
                                            <Td>
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${riskBadge(row.risk)}`}>
                                                    {row.risk}
                                                </span>
                                            </Td>
                                        </Tr>
                                    ))
                                )}
                            </TBody>
                        </TableContainer>
                    </div>

                    {/* fuel table */}
                    <div className="avoid-break">
                        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                            <i className="fas fa-gas-pump text-primary"></i>Fuel efficiency
                        </h3>
                        <TableContainer>
                            <THead>
                                <tr><Th>Bus</Th><Th>km/L</Th><Th>Baseline</Th><Th>Gap</Th></tr>
                            </THead>
                            <TBody>
                                {report.fuelTable.length === 0 ? (
                                    <Tr>
                                        <Td colSpan={4} className="py-8 text-center text-sm text-muted">
                                            <i className="fas fa-gas-pump mr-2 text-muted"></i>
                                            No fuel fill-to-fill data for this period.
                                        </Td>
                                    </Tr>
                                ) : (
                                    report.fuelTable.map((row) => (
                                        <Tr key={row.busId}>
                                            <Td className="font-semibold text-foreground">{row.registrationNo ?? "—"}</Td>
                                            <Td>{row.kmplActual ?? "—"}</Td>
                                            <Td>{row.kmplBaseline ?? "—"}</Td>
                                            <Td className={row.gapPct != null && row.gapPct > 15 ? "font-semibold text-danger" : "text-muted"}>
                                                {row.gapPct != null ? `${row.gapPct}%` : "—"}
                                            </Td>
                                        </Tr>
                                    ))
                                )}
                            </TBody>
                        </TableContainer>
                    </div>

                    {/* learned rules */}
                    {report.learnedRules.length > 0 && (
                        <div className="avoid-break rounded-2xl border border-border bg-surface p-5">
                            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                                <i className="fas fa-wand-magic-sparkles text-primary"></i>Learned rules applied
                            </h3>
                            <ul className="space-y-2 text-sm text-ink2">
                                {report.learnedRules.map((r) => (
                                    <li key={r.ruleId} className="flex items-center justify-between gap-2">
                                        <span>{r.description}</span>
                                        <span className="shrink-0 rounded-full bg-sub-header px-2 py-0.5 text-xs font-semibold text-muted">
                                            applied {r.hits}×
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}

            {/* history */}
            {/* {history.length > 0 && (
                <div className="no-print mt-8">
                    <h3 className="mb-2 text-sm font-semibold text-foreground">Past reports</h3>
                    <div className="flex flex-col gap-2">
                        {history.map((h) => (
                            <button
                                key={h._id}
                                onClick={() => setViewingId(h._id)}
                                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-sm ${viewingId === h._id ? "border-primary bg-primary-soft/20" : "border-border bg-surface"
                                    }`}
                            >
                                <span className="font-medium text-foreground">{fmtDate(h.startDate)} – {fmtDate(h.endDate)}</span>
                                <span className="text-xs text-muted">{fmtDateTime(h.generatedAt)}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )} */}
        </div>
    );
}