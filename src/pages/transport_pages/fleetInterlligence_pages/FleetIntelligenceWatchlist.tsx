// import { useGetFleetWatchlist, type IFleetIntelligenceParams } from "../../../api_services/transport_api/fleetIntelligenceApi";
// import { TableContainer, THead, Th, TBody, Tr, Td } from "../../../shared/ui/TableLayout";

// function riskBadgeClasses(risk: number) {
//     if (risk >= 70) return "bg-danger/10 text-danger";
//     if (risk >= 40) return "bg-warning/10 text-warning";
//     return "bg-success/10 text-success";
// }

// function riskDotClasses(risk: number) {
//     if (risk >= 70) return "bg-danger";
//     if (risk >= 40) return "bg-warning";
//     return "bg-success";
// }

// interface FleetIntelligenceWatchlistProps {
//     params: IFleetIntelligenceParams;
//     enabled?: boolean;
// }

// export default function FleetIntelligenceWatchlist({ params, enabled = true }: FleetIntelligenceWatchlistProps) {
//     const { data, isLoading, isError, error } = useGetFleetWatchlist(params, enabled);


//     const rows = data?.data ?? [];

//     return (
//         <section className="w-full">
//             <div className="mb-1 flex items-center gap-2">
//                 <i className="fas fa-flag text-primary"></i>
//                 <h2 className="text-sm font-semibold text-foreground sm:text-base">Watchlist</h2>
//             </div>
//             <p className="mb-4 text-xs font-medium text-muted">
//                 Buses and drivers ranked by risk score: anomalies, efficiency gap and adherence gap.
//             </p>

//             {isLoading ? (
//                 <div className="flex flex-col items-center justify-center gap-3 py-20">
//                     <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft/30">
//                         <i className="fas fa-spinner fa-spin text-xl text-primary"></i>
//                     </div>
//                     <p className="text-sm font-medium text-muted">Loading watchlist…</p>
//                 </div>
//             ) : isError ? (
//                 <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center sm:px-5">
//                     <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger/10">
//                         <i className="fas fa-triangle-exclamation text-xl text-danger"></i>
//                     </div>
//                     <div>
//                         <p className="text-sm font-semibold text-danger">Couldn&apos;t load the watchlist</p>
//                         {error instanceof Error && (
//                             <p className="mt-1 text-xs text-muted">{error.message}</p>
//                         )}
//                     </div>
//                 </div>
//             ) : rows.length === 0 ? (
//                 <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center sm:px-5">
//                     <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
//                         <i className="fas fa-flag-checkered text-xl text-muted"></i>
//                     </div>
//                     <p className="text-sm font-medium text-muted">No bus activity found for this range.</p>
//                 </div>
//             ) : (
//                 <TableContainer className="rounded-none border-0 shadow-none">
//                     <THead>
//                         <tr>
//                             <Th>Rank</Th>
//                             <Th>Bus / Driver</Th>
//                             <Th>Trips</Th>
//                             <Th>Km/L (base)</Th>
//                             <Th>Adherence</Th>
//                             <Th>Open flags</Th>
//                             <Th>Risk</Th>
//                         </tr>
//                     </THead>
//                     <TBody>
//                         {rows.map((row, idx) => (
//                             <Tr key={row.busId}>
//                                 <Td className="font-medium text-muted">{idx + 1}</Td>
//                                 <Td>
//                                     <div className="font-semibold text-foreground">
//                                         {row.busNumber ?? row.registrationNo ?? "—"}
//                                     </div>
//                                     <div className="text-xs text-muted">{row.driverNames}</div>
//                                 </Td>
//                                 <Td className="font-medium">{row.trips}</Td>
//                                 <Td className="font-medium">
//                                     <span className={row.flagged ? "font-semibold text-danger" : "font-semibold text-foreground"}>
//                                         {row.kmplGps ?? "—"}
//                                     </span>
//                                     {row.kmplOdometer != null && (
//                                         <span className="ml-1 text-xs text-muted">({row.kmplOdometer})</span>
//                                     )}
//                                 </Td>
//                                 <Td>{row.adherencePct != null ? `${row.adherencePct}%` : "—"}</Td>
//                                 <Td>{row.openFlags}</Td>
//                                 <Td>
//                                     <span
//                                         className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${riskBadgeClasses(
//                                             row.risk
//                                         )}`}
//                                     >
//                                         <span className={`h-1.5 w-1.5 rounded-full ${riskDotClasses(row.risk)}`}></span>
//                                         {row.risk}
//                                     </span>
//                                 </Td>
//                             </Tr>
//                         ))}
//                     </TBody>
//                 </TableContainer>
//             )}
//         </section>
//     );
// }

//  second version
import { useGetFleetWatchlistV1, type IFleetIntelligenceParams } from "../../../api_services/transport_api/fleetIntelligenceApi";
import { TableContainer, THead, Th, TBody, Tr, Td } from "../../../shared/ui/TableLayout";

function flaggedBadgeClasses(flagged: boolean) {
    return flagged ? "bg-danger/10 text-danger" : "bg-success/10 text-success";
}
function flaggedDotClasses(flagged: boolean) {
    return flagged ? "bg-danger" : "bg-success";
}

function riskBadgeClasses(risk: number) {
    if (risk >= 70) return "bg-danger/10 text-danger";
    if (risk >= 40) return "bg-warning/10 text-warning";
    return "bg-success/10 text-success";
}
function riskDotClasses(risk: number) {
    if (risk >= 70) return "bg-danger";
    if (risk >= 40) return "bg-warning";
    return "bg-success";
}

interface FleetIntelligenceWatchlistProps {
    params: IFleetIntelligenceParams;
    enabled?: boolean;
}

export default function FleetIntelligenceWatchlist({ params, enabled = true }: FleetIntelligenceWatchlistProps) {
    const { data, isLoading, isError, error } = useGetFleetWatchlistV1(params, enabled);

    const rows = data?.data ?? [];

    return (
        <section className="w-full">
            <div className="mb-1 flex items-center gap-2">
                <i className="fas fa-flag text-primary"></i>
                <h2 className="text-sm font-semibold text-foreground sm:text-base">Watchlist</h2>
            </div>
            <p className="mb-4 text-xs font-medium text-muted">
                Bus and driver pairs ranked by risk: fuel-efficiency gap, route adherence and open flags.
            </p>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-20">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft/30">
                        <i className="fas fa-spinner fa-spin text-xl text-primary"></i>
                    </div>
                    <p className="text-sm font-medium text-muted">Loading watchlist…</p>
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center sm:px-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger/10">
                        <i className="fas fa-triangle-exclamation text-xl text-danger"></i>
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-danger">Couldn&apos;t load the watchlist</p>
                        {error instanceof Error && (
                            <p className="mt-1 text-xs text-muted">{error.message}</p>
                        )}
                    </div>
                </div>
            ) : rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center sm:px-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
                        <i className="fas fa-flag-checkered text-xl text-muted"></i>
                    </div>
                    <p className="text-sm font-medium text-muted">No bus activity found for this range.</p>
                </div>
            ) : (
                <TableContainer className="rounded-none border-0 shadow-none">
                    <THead>
                        <tr>
                            <Th>Rank</Th>
                            <Th>Bus</Th>
                            <Th>Driver</Th>
                            <Th>Trips</Th>
                            <Th>Km/L (base)</Th>
                            <Th>Adherence</Th>
                            <Th>Open flags</Th>
                            <Th>Bus flagged</Th>
                            <Th>Risk</Th>
                        </tr>
                    </THead>
                    <TBody>
                        {rows.map((row, idx) => (
                            <Tr key={`${row.busId}-${row.driverId}`}>
                                <Td className="font-medium text-muted">{idx + 1}</Td>
                                <Td>
                                    <div className="font-semibold text-foreground">
                                        {row?.registrationNo ?? row?.busNumber ?? "—"}
                                    </div>
                                    <div className="text-xs text-muted">{row.gpsKm || "N/A"} km</div>
                                </Td>
                                <Td className="font-medium text-foreground">{row.driverName || "N/A"}</Td>
                                <Td className="font-medium">{row.trips}</Td>
                                <Td className="font-medium">
                                    <span className={row.flaggedBus ? "font-semibold text-danger" : "font-semibold text-foreground"}>
                                        {row.kmplGps ?? "—"}
                                    </span>
                                    {row.kmplOdometerBus != null && (
                                        <span className="ml-1 text-xs text-muted">({row.kmplOdometerBus})</span>
                                    )}
                                </Td>
                                <Td>{row.adherencePct != null ? `${row.adherencePct}%` : "—"}</Td>
                                <Td>{row.openFlags}</Td>
                                <Td>
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${flaggedBadgeClasses(
                                            row.flaggedBus
                                        )}`}
                                    >
                                        <span className={`h-1.5 w-1.5 rounded-full ${flaggedDotClasses(row.flaggedBus)}`}></span>
                                        {row.flaggedBus ? "Flagged" : "OK"}
                                    </span>
                                </Td>
                                <Td>
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${riskBadgeClasses(
                                            row.risk
                                        )}`}
                                    >
                                        <span className={`h-1.5 w-1.5 rounded-full ${riskDotClasses(row.risk)}`}></span>
                                        {row.risk}
                                    </span>
                                </Td>
                            </Tr>
                        ))}
                    </TBody>
                </TableContainer>
            )}
        </section>
    );
}