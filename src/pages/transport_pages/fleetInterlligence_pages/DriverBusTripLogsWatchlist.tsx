import { Fragment, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    useGetDriverBusTripLogsV1,
    type IFleetIntelligenceParams,
    type IDriverBusTripLogsV1Entry,
    type ITripLogEntry,
    type IBusStudentEntry,

} from "../../../api_services/transport_api/fleetIntelligenceApi";
import { TableContainer, THead, Th, TBody, Tr, Td } from "../../../shared/ui/TableLayout";
import { Button } from "../../../shared/ui/Button";

function statusBadgeClasses(status: string) {
    return status === "completed" ? "bg-success/10 text-success" : "bg-warning/10 text-warning";
}
function statusDotClasses(status: string) {
    return status === "completed" ? "bg-success" : "bg-warning";
}

function formatDate(value: string | null) {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function formatTime(value: string | null) {
    if (!value) return "—";
    return new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

interface DriverBusTripLogsProps {
    params: IFleetIntelligenceParams;
    enabled?: boolean;
}

export default function DriverBusTripLogsWatchlist({ params, enabled = true }: DriverBusTripLogsProps) {
    const navigate = useNavigate()
    const { data, isLoading, isError, error } = useGetDriverBusTripLogsV1(params, enabled);
    const rows = data?.data ?? [];

    // Which bus+driver rows have their trip breakdown open — keyed the same way
    // the backend keys a row, so expanding one pair never touches another.
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const toggleRow = (key: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            next.has(key) ? next.delete(key) : next.add(key);
            return next;
        });
    };

    // NEW — per-row view toggle, 'trips' is the default; a row shows ONE of
    // the two tables at a time, never both
    const [rowView, setRowView] = useState<Map<string, "trips" | "students">>(new Map());
    const viewFor = (key: string) => rowView.get(key) ?? "trips";
    const toggleView = (key: string) => {
        setRowView((prev) => {
            const next = new Map(prev);
            next.set(key, viewFor(key) === "trips" ? "students" : "trips");
            return next;
        });
    };

    const totalKm = (row: IDriverBusTripLogsV1Entry) => row.trips.reduce((sum, t) => sum + (t.trackedKm || 0), 0);
    const openTripsCount = (row: IDriverBusTripLogsV1Entry) =>
        row.trips.filter((t) => t.tripStatus !== "completed").length;

    return (
        <section className="w-full">
            <div className="mb-1 flex items-center gap-2">
                <i className="fas fa-id-card-clip text-primary"></i>
                <h2 className="text-sm font-semibold text-foreground sm:text-base">Driver &amp; Bus Trip Logs</h2>
            </div>
            <p className="mb-4 text-xs font-medium text-muted">
                Every bus–driver pair for this range. Expand a row to see its individual daily trip logs.
            </p>

            {isLoading ? (
                <div className="flex flex-col border-2 rounded-md border-border items-center justify-center gap-3 py-20">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft/30">
                        <i className="fas fa-spinner fa-spin text-xl text-primary"></i>
                    </div>
                    <p className="text-sm font-medium text-muted">Loading trip logs…</p>
                </div>
            ) : isError ? (
                <div className="flex flex-col border-2 rounded-md border-border items-center justify-center gap-3 px-4 py-20 text-center sm:px-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                        <i className="fas fa-triangle-exclamation text-xl text-primary"></i>
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-primary">Couldn&apos;t load trip logs</p>
                        {error instanceof Error && <p className="mt-1 text-xs text-muted">{error.message}</p>}
                    </div>
                </div>
            ) : rows.length === 0 ? (
                <div className="flex flex-col border-2 rounded-md border-border items-center justify-center gap-3 px-4 py-20 text-center sm:px-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
                        <i className="fas fa-road-circle-exclamation text-xl text-muted"></i>
                    </div>
                    <p className="text-sm font-medium text-muted">No trips found for this range.</p>
                </div>
            ) : (
                <TableContainer className="rounded-none border-0 shadow-none">
                    <THead>
                        <tr>
                            <Th className="w-8">S.No</Th>
                            <Th>Bus</Th>
                            <Th>Driver</Th>
                            <Th>Trips</Th>
                            <Th>Tracked km</Th>
                            <Th>Open trips</Th>
                            <Th>Actions</Th>
                        </tr>
                    </THead>
                    <TBody>
                        {rows.map((row, idx) => {
                            const key = `${row.busId}-${row.driverId}`;
                            const isOpen = expanded.has(key);
                            const open = openTripsCount(row);
                            return (
                                <Fragment key={key}>
                                    <Tr className="cursor-pointer" onClick={() => toggleRow(key)}>
                                        <Td>
                                            {idx + 1}
                                        </Td>
                                        {/* <Td>
                                            <div className="font-semibold text-foreground">
                                                {row.registrationNo ?? row.busNumber ?? "—"}
                                            </div>
                                        </Td>
                                        <Td className="font-medium text-foreground">{row.driverName || "N/A"}</Td> */}

                                        <Td>
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-foreground">
                                                    {row.registrationNo ?? row.busNumber ?? "—"}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`../bus/single/${row.busId}`);
                                                    }}
                                                    title="View bus profile"
                                                    className="w-5 h-5  cursor-pointer shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors"
                                                >
                                                    <i className="fas fa-arrow-up-right-from-square text-[9px]"></i>
                                                </button>
                                            </div>
                                        </Td>
                                        <Td className="font-medium text-foreground">
                                            <div className="flex items-center gap-2">
                                                <span>{row.driverName || "N/A"}</span>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`../driver/single/${row.driverId}`);
                                                    }}
                                                    title="View driver profile"
                                                    className="w-5 h-5 cursor-pointer shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors"
                                                >
                                                    <i className="fas fa-arrow-up-right-from-square text-[9px]"></i>
                                                </button>
                                            </div>
                                        </Td>
                                        <Td className="font-medium">{row.tripsCount}</Td>
                                        <Td className="font-medium">{totalKm(row).toFixed(1)} km</Td>
                                        <Td>
                                            {open > 0 ? (
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-warning"></span>
                                                    {open} ongoing
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
                                                    All closed
                                                </span>
                                            )}
                                        </Td>
                                        <Td>
                                            <i
                                                className={`fas fa-chevron-right text-xs text-muted transition-transform ${isOpen ? "rotate-90" : ""
                                                    }`}
                                            ></i>
                                        </Td>
                                    </Tr>
                                   

                                    {isOpen && (
                                        <Tr className="bg-sub-header/40">
                                            <Td colSpan={7} className="p-0">
                                                <div className="px-4 py-3 sm:px-10">
                                                    <div className="mb-2 flex items-center justify-between">
                                                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                                                            {viewFor(key) === "trips" ? "Daily trip logs" : "Students on this bus"}
                                                        </span>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => toggleView(key)}
                                                        >
                                                            <i className={`fas ${viewFor(key) === "trips" ? "fa-user-group" : "fa-road"} mr-1.5 text-[11px]`}></i>
                                                            {viewFor(key) === "trips"
                                                                ? `View students on this bus (${row.studentsCount})`
                                                                : "View daily trip logs"}
                                                        </Button>
                                                    </div>
                                                    {viewFor(key) === "trips" ? (
                                                    <table className="w-full border-separate border-spacing-y-1.5">
                                                        <thead>
                                                            <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
                                                                <th className="px-3 pb-1">S.No</th>
                                                                <th className="px-3 pb-1">Daily log no</th>
                                                                <th className="px-3 pb-1">Date</th>
                                                                <th className="px-3 pb-1">Start → End</th>
                                                                <th className="px-3 pb-1">Status</th>
                                                                <th className="px-3 pb-1">Tracked km</th>
                                                                <th className="px-3 pb-1">Km run</th>
                                                                <th className="px-3 pb-1">Odometer</th>
                                                                <th className="px-3 pb-1">Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {row.trips.map((trip, tripIdx) => (
                                                                <TripLogRow key={trip.tripId} trip={trip} idx={tripIdx} />
                                                            ))}
                                                        </tbody>
                                                    </table>
 ) : (
                                                        <StudentsOnBusTable students={row.students} />
                                                    )}
                                                </div>
                                            </Td>
                                        </Tr>
                                    )}
                                </Fragment>
                            );
                        })}
                    </TBody>
                </TableContainer>
            )}
        </section>
    );
}


function TripLogRow({ trip, idx }: { trip: ITripLogEntry; idx: number }) {
    const navigate = useNavigate();
    const odometerKnown = trip.openingOdometer != null && trip.closingOdometer != null;
    return (
        <tr className="rounded-lg bg-background text-xs">
            <td className="whitespace-nowrap rounded-l-lg px-3 py-2 font-medium text-muted">{idx + 1}</td>
            <td className="whitespace-nowrap px-3 py-2 font-semibold text-foreground">
                {trip.dailyLogNo ?? "—"}
            </td>
            <td className="whitespace-nowrap px-3 py-2 text-muted">{formatDate(trip.date)}</td>
            <td className="whitespace-nowrap px-3 py-2 text-foreground">
                {formatTime(trip.tripStartedAt)} → {formatTime(trip.tripEndedAt)}
            </td>
            <td className="whitespace-nowrap px-3 py-2">
                <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold ${statusBadgeClasses(
                        trip.tripStatus
                    )}`}
                >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusDotClasses(trip.tripStatus)}`}></span>
                    {trip.tripStatus}
                </span>
            </td>
            <td className="whitespace-nowrap px-3 py-2 font-medium text-foreground">
                {trip.trackedKm?.toFixed(1) ?? "0.0"} km
            </td>
            <td className="whitespace-nowrap px-3 py-2 text-muted">{trip.kmRun ?? "—"}</td>
            <td className="whitespace-nowrap px-3 py-2 text-muted">
                {odometerKnown ? (
                    `${trip.openingOdometer} → ${trip.closingOdometer}`
                ) : (
                    <span className="inline-flex items-center gap-1 text-warning">
                        <i className="fas fa-circle-exclamation"></i> not logged
                    </span>
                )}
            </td>
            <td className="whitespace-nowrap rounded-r-lg px-3 py-2">
                <button
                    type="button"
                    onClick={() => navigate(`../dailytriplog?trip=${trip.tripId}`)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                >
                    <i className="fas fa-arrow-up-right-from-square text-[10px]"></i>
                    View
                </button>
            </td>
        </tr>
    );
}


function StudentsOnBusTable({ students }: { students: IBusStudentEntry[] }) {
    if (students.length === 0) {
        return (
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sub-header">
                    <i className="fas fa-user-group text-xl text-muted"></i>
                </div>
                <p className="text-sm font-medium text-muted">No students assigned to this bus.</p>
            </div>
        );
    }  
    return (
        <div className="mt-2 overflow-x-auto">
            <table className="w-full border-separate border-spacing-y-1.5 text-xs">
                <thead>
                    <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
                        <th className="px-3 pb-1">S.No</th>
                        <th className="px-3 pb-1">Student</th>
                        <th className="px-3 pb-1">Class</th>
                        <th className="px-3 pb-1">Section</th>
                        <th className="px-3 pb-1">Father</th>
                        <th className="px-3 pb-1">Mother</th>
                        <th className="px-3 pb-1">Mobile</th>
                        <th className="px-3 pb-1">Alternate</th>
                    </tr>
                </thead>
                <tbody>
                    {students.map((s, idx) => (
                        <tr key={s.studentId} className="rounded-lg bg-background">
                            <td className="whitespace-nowrap rounded-l-lg px-3 py-2 font-medium text-muted">{idx + 1}</td>
                            <td className="whitespace-nowrap px-3 py-2 font-semibold text-foreground">{s.studentName}</td>
                            <td className="whitespace-nowrap px-3 py-2  font-medium text-muted">{s.className ?? "—"}</td>
                            <td className="whitespace-nowrap px-3 py-2  font-medium text-muted">{s.sectionName ?? "—"}</td>
                            <td className="whitespace-nowrap px-3 py-2  font-medium text-muted">{s.fatherName ?? "—"}</td>
                            <td className="whitespace-nowrap px-3 py-2  font-medium text-muted">{s.motherName ?? "—"}</td>
                            <td className="whitespace-nowrap px-3 py-2  font-medium text-foreground">{s.mobileNumber ?? "—"}</td>
                            <td className="whitespace-nowrap rounded-r-lg font-medium px-3 py-2 text-muted">{s.alternateMobile ?? "—"}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}