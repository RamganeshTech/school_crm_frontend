import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
    useGetTodaysAssignments,
    useGetAssignmentKpis,
    useCreateSubstitute,
    type ITodaysAssignmentRow,
    type ICreateSubstitutePayload,
} from "../../../api_services/transport_api/busAssignmentApi"; // adjust path to wherever the hooks file lives
import { useAuthData } from "../../../hooks/useAuthData";
import { useGetBusDropDown } from "../../../api_services/transport_api/busApi";
import { TableContainer, THead, TBody, Tr, Th, Td } from "../../../shared/ui/TableLayout";
import { Button } from "../../../shared/ui/Button";
import { useGetUserDropDownByRole } from "../../../api_services/auth_api/authApi";
import { SearchSelect, type SelectOption } from "../../../shared/ui/SearchSelect";
import { SideModal } from "../../../shared/ui/SideModal";
import { formatDate } from "../../../utils/utils";


function getMsUntilMidnightIST() {
    const nowIST = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const midnight = new Date(nowIST);
    midnight.setHours(24, 0, 0, 0);
    return midnight.getTime() - nowIST.getTime();
}

function formatCountdown(ms: number) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
}

function useRevertCountdown() {
    const [msLeft, setMsLeft] = useState(getMsUntilMidnightIST());

    useEffect(() => {
        const id = setInterval(() => setMsLeft(getMsUntilMidnightIST()), 1000);
        return () => clearInterval(id);
    }, []);

    return formatCountdown(msLeft);
}

// ---------- assignment type → badge styling ----------

const TYPE_STYLES: Record<string, { label: string; dot: string; text: string; bg: string }> = {
    default: { label: "Default", dot: "bg-slate-400", text: "text-slate-700", bg: "bg-slate-100" },
    self_switch: { label: "Self-switch", dot: "bg-violet-500", text: "text-violet-700", bg: "bg-violet-50" },
    substitute: { label: "Substitute", dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50" },
    unassigned: { label: "Unassigned", dot: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50" },
};

export function TypeBadge({ type }: { type: ITodaysAssignmentRow["assignmentType"] }) {
    const style = TYPE_STYLES[type] ?? TYPE_STYLES.default;
    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
            {style.label}
        </span>
    );
}


// ---------- KPI card ----------

function KpiCard({ icon, label, value, accent }: { icon: string; label: string; value: React.ReactNode; accent: string }) {
    return (
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${accent}`}>
                <i className={`fas ${icon} text-lg`} />
            </div>
            <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
                <p className="truncate text-xl font-bold text-slate-900">{value}</p>
            </div>
        </div>
    );
}

// ---------- row renderers (shared data, two layouts) ----------
function AssignmentTableRow({ row, idx }: { row: ITodaysAssignmentRow, idx: number }) {
    return (
        <Tr>
            <Td className="font-semibold text-foreground">
                <span className="font-normal text-muted">{idx + 1}</span>
            </Td>
            <Td className="font-semibold text-foreground">
                {row.registrationNo ?? row.busNumber ?? "—"}
                {row.busNumber && (
                    <span className="block text-xs font-normal text-muted">{row.busNumber}</span>
                )}
            </Td>
            <Td>
                {row.driverName ?? <span className="text-muted font-semibold ">Unassigned</span>}
                {row.driverPhone && <span className="block text-xs text-muted">{row.driverPhone}</span>}
            </Td>
            <Td>
                <TypeBadge type={row.assignmentType} />
            </Td>
            {/* <Td className="text-muted font-semibold">{formatValidTill(row.validTo)}</Td> */}
            <Td className="text-muted font-semibold">{formatDate(row.validTo, { fallback: "__", variant: "long" })}</Td>
        </Tr>
    );
}

function AssignmentMobileCard({ row }: { row: ITodaysAssignmentRow }) {
    return (
        <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="font-semibold text-slate-900">{row.busNumber ?? row.registrationNo ?? "—"}</p>
                    {row.registrationNo && row.busNumber && <p className="text-xs text-muted">{row.registrationNo}</p>}
                </div>
                <TypeBadge type={row.assignmentType} />
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
                <div>
                    <p className="font-semibold text-slate-800">{row.driverName ?? "Unassigned"}</p>
                    {row.driverPhone && <p className="text-xs text-muted">{row.driverPhone}</p>}
                </div>
                {/* <p className="text-xs text-muted">Till {formatValidTill(row.validTo)}</p> */}
                <p className="text-xs text-muted">Till {formatDate(row.validTo, { fallback: "__" , variant: "long"})}</p>
            </div>
        </div>
    );
}

function SubstitutionDrawer({
    open,
    onClose,
    buses,
    drivers,
}: {
    open: boolean;
    onClose: () => void;
    buses: SelectOption[];
    drivers: SelectOption[];
}) {
    const createSubstitute = useCreateSubstitute();
    const today = new Date().toISOString().slice(0, 10);

    const [form, setForm] = useState<ICreateSubstitutePayload>({
        busId: "",
        userId: "",
        reason: "",
        validFrom: today,
        validTo: today,
    });

    useEffect(() => {
        if (!open) setForm({ busId: "", userId: "", reason: "", validFrom: today, validTo: today });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!form.busId || !form.userId || !form.validFrom || !form.validTo) return;
        try {
            await createSubstitute.mutateAsync(form);
            onClose();
        } catch {
            // error surfaced below via createSubstitute.error
        }
    };

    return (
        <SideModal isOpen={open} onClose={onClose} title="Add substitute driver">
            <form onSubmit={handleSubmit} className="flex min-h-full flex-col gap-4">
                <p className="-mt-2 text-xs text-muted">Covers a bus for a chosen date range</p>

                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700">Bus</label>
                    <SearchSelect
                        options={buses.map((b) => ({ value: b.value, label: b.label }))}
                        value={form.busId}
                        onChange={(data) => setForm((f) => ({ ...f, busId: String(data.value) }))}
                        placeholder="Select bus"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700">Substitute driver</label>
                    <SearchSelect
                        options={drivers.map((d) => ({ value: d.value, label: d.label }))}
                        value={form.userId}
                        onChange={(data) => setForm((f) => ({ ...f, userId: String(data.value) }))}
                        placeholder="Select driver"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-700">Valid from</label>
                        <input
                            required
                            type="date"
                            value={form.validFrom}
                            onChange={(e) => setForm((f) => ({ ...f, validFrom: e.target.value }))}
                            className="rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-700">Valid till</label>
                        <input
                            required
                            type="date"
                            value={form.validTo}
                            min={form.validFrom}
                            onChange={(e) => setForm((f) => ({ ...f, validTo: e.target.value }))}
                            className="rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700">Reason (optional)</label>
                    <textarea
                        rows={3}
                        value={form.reason}
                        onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                        placeholder="e.g. regular driver on leave"
                        className="resize-none rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                    />
                </div>

                {createSubstitute.isError && (
                    <p className="text-xs font-semibold text-rose-600">{(createSubstitute.error as Error).message}</p>
                )}

                <div className="mt-auto flex gap-3 border-t border-border pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 rounded-lg border border-border py-2.5 text-sm font-semibold text-slate-700"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={createSubstitute.isPending}
                        className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                    >
                        {createSubstitute.isPending ? "Saving..." : "Save substitute"}
                    </button>
                </div>
            </form>
        </SideModal>
    );
}

// ---------- page ----------

export default function DriverSubstitute() {
    const { schoolId } = useAuthData();

    const { data: rows, isLoading: rowsLoading, isError: rowsError } = useGetTodaysAssignments();
    const { data: kpis, isLoading: kpisLoading } = useGetAssignmentKpis();
    const revertsIn = useRevertCountdown();

    const [drawerOpen, setDrawerOpen] = useState(false);

    // TODO: these two are placeholders — wire to your real Bus/Driver directory hooks.
    const { data: busesRaw } = useGetBusDropDown({ schoolId: schoolId! });
    const { data: driversRaw } = useGetUserDropDownByRole({ schoolId: schoolId!, role: "driver" });

    const buses: SelectOption[] = useMemo(
        () => (busesRaw ?? []).map((b: any) => ({ value: b._id, label: b.registrationNo ?? b._id })),
        [busesRaw]
    );
    const drivers: SelectOption[] = useMemo(
        () => (driversRaw ?? []).map((d: any) => ({ value: d._id, label: d.userName ?? d._id })),
        [driversRaw]
    );

    return (
        <div className="min-h-screen bg-surface">
            <div className="mx-auto max-w-full  px-4 py-6 sm:px-6 lg:px-8">
                {/* header */}
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2 mb-6">
                    <div>
                        <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-3">
                            <i className="fas fa-right-left text-primary"></i>
                            Bus & Driver Assignments • Today      
                        </h1>
                        <p className="text-xs lg:text-sm text-muted mt-1">
                            Who's actually driving each bus right now — default roster, self-switches and admin-assigned substitutes.
                        </p>
                    </div>

                    <Button onClick={() => setDrawerOpen(true)} leftIcon="fas fa-circle-plus" variant="primary">
                        <span className="hidden md:block">Add Substitution</span>
                        <span className="block md:hidden">Substitution</span>
                    </Button>
                </header>

                {/* KPI cards */}
                <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <KpiCard icon="fa-clock" label="Self-switches revert in" value={revertsIn} accent="bg-primary/10  text-primary" />
                    <KpiCard
                        icon="fa-right-left"
                        label="Self-switches today"
                        value={kpisLoading ? "—" : kpis?.selfSwitchesToday ?? 0}
                        accent="bg-violet-50 text-violet-600"
                    />
                    <KpiCard
                        icon="fa-user-group"
                        label="Substitutions today"
                        value={kpisLoading ? "—" : kpis?.substitutionsToday ?? 0}
                        accent="bg-amber-50 text-amber-600"
                    />
                </div>

                {/* table — md and up */}
                <div className="hidden overflow-hidden rounded-2xl  bg-white shadow-sm md:block">
                    <div className="hidden md:block">
                        <TableContainer>
                            <THead className="sticky top-0 z-10 bg-background after:absolute after:bottom-0 after:left-0 after:right-0">
                                <Tr>
                                    <Th>S.No</Th>
                                    <Th>Bus</Th>
                                    <Th>Driver</Th>
                                    <Th>Type</Th>
                                    <Th>Valid till</Th>
                                </Tr>
                            </THead>
                            <TBody>
                                {rowsLoading ? (
                                    <Tr>
                                        <Td className="text-center text-muted py-8">
                                            <i className="fas fa-circle-notch fa-spin mr-2" />
                                            Loading assignments...
                                        </Td>
                                    </Tr>
                                ) : rowsError ? (
                                    <Tr>
                                        <Td className="text-center text-rose-600 py-8">Couldn't load today's assignments.</Td>
                                    </Tr>
                                ) : !rows || rows.length === 0 ? (
                                    <Tr>
                                        <Td className="text-center text-muted py-8">No buses found for today.</Td>
                                    </Tr>
                                ) : (
                                    rows.map((row, idx) => <AssignmentTableRow key={row.busId} row={row} idx={idx} />)
                                )}
                            </TBody>
                        </TableContainer>
                    </div>
                </div>

                {/* cards — below md */}
                <div className="flex flex-col gap-3 md:hidden">
                    {rowsLoading && (
                        <div className="rounded-xl border border-border bg-white p-6 text-center text-sm text-muted">
                            <i className="fas fa-circle-notch fa-spin mr-2" />
                            Loading assignments...
                        </div>
                    )}
                    {!rowsLoading && rowsError && (
                        <div className="rounded-xl border border-border bg-white p-6 text-center text-sm text-rose-600">
                            Couldn't load today's assignments.
                        </div>
                    )}
                    {!rowsLoading && !rowsError && rows?.length === 0 && (
                        <div className="rounded-xl border border-border bg-white p-6 text-center text-sm text-muted">
                            No buses found for today.
                        </div>
                    )}
                    {rows?.map((row) => (
                        <AssignmentMobileCard key={row.busId} row={row} />
                    ))}
                </div>
            </div>

            <SubstitutionDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} buses={buses} drivers={drivers} />
        </div>
    );
}