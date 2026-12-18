// UserAttendanceTab.tsx
import { useMemo, useState, useEffect } from 'react';
import { useGetMyMonthlyAttendance, useMarkMyAttendance } from '../../../api_services/staffAttendance_api/staffAttendanceApi';
import { SideModal } from '../../../shared/ui/SideModal';
import { Button } from '../../../shared/ui/Button';
import { toast } from '../../../shared/ui/ToastContext';

interface UserAttendanceTabProps {
    schoolId: string;
    canEdit?: boolean;
}

type StaffStatus = "present" | "absent" | "late" | "half-day";

const STATUS_OPTIONS: {
    key: StaffStatus; label: string; icon: string;
    idleClasses: string; activeClasses: string;
}[] = [
        {
            key: 'present', label: 'Present', icon: 'fa-solid fa-circle-check',
            idleClasses: 'bg-success/10 border-success/30 text-success',
            activeClasses: 'bg-success border-success text-inverse'
        },
        {
            key: 'absent', label: 'Absent', icon: 'fa-solid fa-circle-xmark',
            idleClasses: 'bg-danger/10 border-danger/30 text-danger',
            activeClasses: 'bg-danger border-danger text-inverse'
        },
        {
            key: 'half-day', label: 'Half Day', icon: 'fa-solid fa-circle-half-stroke',
            idleClasses: 'bg-warning/10 border-warning/30 text-warning',
            activeClasses: 'bg-warning border-warning text-inverse'
        },
        {
            key: 'late', label: 'Late', icon: 'fa-solid fa-clock',
            idleClasses: 'bg-yellow-400/20 border-yellow-500/40 text-yellow-700',
            activeClasses: 'bg-yellow-500 border-yellow-500 text-white'
        },
    ];

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toISODate = (d: Date) => d.toISOString().split('T')[0]!;

const cellClasses: Record<string, string> = {
    present: 'bg-success text-inverse',
    absent: 'bg-danger text-inverse',
    'half-day': 'bg-warning text-inverse',
    late: 'bg-warning text-inverse',
    '': 'bg-border-soft text-muted',
};

export function UserAttendanceTab({ schoolId, canEdit = true }: UserAttendanceTabProps) {
    const today = useMemo(() => new Date(), []);
    const [viewYear, setViewYear] = useState(today.getFullYear());
    const [viewMonth, setViewMonth] = useState(today.getMonth() + 1); // 1-12

    const [isMarkOpen, setIsMarkOpen] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState<StaffStatus | ''>('');
    const [remark, setRemark] = useState('');

    const { data: monthlyData, isLoading, refetch } = useGetMyMonthlyAttendance({
        schoolId,
        year: viewYear,
        month: viewMonth,
    });

    const markMutation = useMarkMyAttendance();

    const todayISO = toISODate(today);
    // const isViewingCurrentMonth =
    //     viewYear === today.getFullYear() && viewMonth === today.getMonth() + 1;

    const todayRecord = monthlyData?.find(d => d.date.split('T')[0] === todayISO);

    useEffect(() => {
        if (isMarkOpen) {
            setSelectedStatus((todayRecord?.status as StaffStatus) || '');
            setRemark('');
        }
    }, [isMarkOpen]);

    const goPrevMonth = () => {
        if (viewMonth === 1) { setViewMonth(12); setViewYear(y => y - 1); }
        else setViewMonth(m => m - 1);
    };
    const goNextMonth = () => {
        if (viewMonth === 12) { setViewMonth(1); setViewYear(y => y + 1); }
        else setViewMonth(m => m + 1);
    };

    const monthLabel = new Date(viewYear, viewMonth - 1, 1).toLocaleString('default', {
        month: 'long',
        year: 'numeric',
    });

    // Build calendar grid
    const calendarCells = useMemo(() => {
        const firstDay = new Date(viewYear, viewMonth - 1, 1);
        const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
        const startOffset = firstDay.getDay(); // 0 = Sun

        const dataByDate = new Map(
            (monthlyData || []).map(d => [d.date.split('T')[0], d])
        );

        const cells: ({ day: number; iso: string } | null)[] = [];
        for (let i = 0; i < startOffset; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) {
            const iso = toISODate(new Date(viewYear, viewMonth - 1, d));
            cells.push({ day: d, iso });
        }
        return { cells, dataByDate };
    }, [viewYear, viewMonth, monthlyData]);

    const handleMarkSubmit = async () => {
        if (!selectedStatus) return;
        try {
            await markMutation.mutateAsync({
                schoolId, date: todayISO, status: selectedStatus, remark: remark || null
            });
            toast.success("Attendance saved!");
            setIsMarkOpen(false);
            refetch();
        } catch (err: any) {
            toast.error(err.message || "Failed to save attendance.");
        }
    };
    return (
        <div className="w-full max-w-full mx-auto sm:px-4 py-2">
            {/* Header: month nav + mark button */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                <div className="flex items-center justify-between sm:justify-start gap-1 bg-sub-header rounded-lg px-1.5 py-1">
                    <button
                        onClick={goPrevMonth}
                        className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-md text-foreground hover:bg-primary-soft active:scale-95 transition-all cursor-pointer"
                        aria-label="Previous month"
                    >
                        <i className="fa-solid fa-chevron-left text-xs sm:text-sm" />
                    </button>
                    <span className="text-sm sm:text-base font-semibold text-foreground min-w-[110px] sm:min-w-[130px] text-center">
                        {monthLabel}
                    </span>
                    <button
                        onClick={goNextMonth}
                        className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-md text-foreground hover:bg-primary-soft active:scale-95 transition-all cursor-pointer"
                        aria-label="Next month"
                    >
                        <i className="fa-solid fa-chevron-right text-xs sm:text-sm" />
                    </button>
                </div>

                {canEdit && !todayRecord?.status && (
                    <button
                        onClick={() => setIsMarkOpen(true)}
                        className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover active:scale-[0.98] text-inverse px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer shadow-sm"
                    >
                        <i className="fa-solid fa-calendar-check text-xs sm:text-sm" />
                        Mark Today's Attendance
                    </button>
                )}
                {canEdit && todayRecord?.status && (
                    <span className="flex items-center justify-center gap-2 bg-success/10 text-success px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium">
                        <i className="fa-solid fa-circle-check text-xs sm:text-sm" />
                        Attendance marked for today
                    </span>
                )}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 mb-3 text-xs text-muted flex-wrap">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-success inline-block" /> Present</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-danger inline-block" /> Absent</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-warning inline-block" /> Half-day / Late</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-border-soft border border-border inline-block" /> Not marked</span>
            </div>

            {/* Calendar */}
            <div className="bg-surface border border-border rounded-xl p-2 sm:p-4 w-full">
                <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-1.5">
                    {WEEK_DAYS.map(d => (
                        <div key={d} className="text-center text-[10px] sm:text-xs font-semibold text-muted py-0.5">
                            {d}
                        </div>
                    ))}
                </div>

                {isLoading ? (
                    <div className="py-10 text-center text-muted text-sm">
                        <i className="fa-solid fa-circle-notch fa-spin mr-2" />
                        Loading attendance...
                    </div>
                ) : (
                    <div className="grid grid-cols-7 gap-1 sm:gap-2">
                        {calendarCells.cells.map((cell, idx) => {
                            if (!cell) return <div key={`empty-${idx}`} />;

                            const record = calendarCells.dataByDate.get(cell.iso);
                            const status = record?.status || '';
                            const isToday = cell.iso === todayISO;

                            return (
                                <div
                                    key={cell.iso}
                                    onClick={() => canEdit && isToday && !todayRecord?.status && setIsMarkOpen(true)}
                                    className={`h-9 sm:h-11 rounded-lg flex items-center justify-center text-xs sm:text-sm font-medium relative transition-all
                                        ${cellClasses[status] || cellClasses['']}
                                        ${isToday ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface' : ''}
                                        ${isToday && canEdit && !todayRecord?.status ? 'cursor-pointer hover:brightness-95 active:scale-95' : ''}
                                    `}
                                >
                                    <span>{cell.day}</span>
                                    {isToday && canEdit && !todayRecord?.status && (
                                        <i className="fa-solid fa-pen text-[7px] sm:text-[8px] absolute top-1 right-1 opacity-60" />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Mark Attendance - Side Modal */}
            <SideModal
                isOpen={isMarkOpen}
                onClose={() => setIsMarkOpen(false)}
                title="Mark Today's Attendance"
            >
                <div className="flex flex-col gap-5">
                    <div>
                        <p className="text-sm text-muted mb-1">Date</p>
                        <p className="text-base font-semibold text-foreground">
                            {today.toLocaleDateString('default', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted mb-2">Status</p>
                        <div className="grid grid-cols-2 gap-2">

                            {STATUS_OPTIONS.map(opt => (
                                <button
                                    key={opt.key}
                                    onClick={() => setSelectedStatus(prev => prev === opt.key ? '' : opt.key)}
                                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all cursor-pointer
                                        ${selectedStatus === opt.key ? opt.activeClasses : opt.idleClasses}
                                    `}
                                >
                                    <i className={opt.icon} />
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <p className="text-sm text-muted mb-2">Remark (optional)</p>
                        <textarea
                            value={remark}
                            onChange={(e) => setRemark(e.target.value)}
                            rows={3}
                            placeholder="Add a note..."
                            className="w-full rounded-lg border border-border bg-background text-foreground text-sm p-3 resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <Button
                        onClick={handleMarkSubmit}
                        isLoading={markMutation.isPending}
                        disabled={!selectedStatus}
                        className="w-full  py-3 rounded-lg text-sm font-semibold "
                    >
                        Save Attendance
                    </Button>
                </div>
            </SideModal>
        </div>
    );
}