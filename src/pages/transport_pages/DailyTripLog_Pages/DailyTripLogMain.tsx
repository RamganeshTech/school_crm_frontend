import React, { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../features/store/store';
import { Outlet, useLocation, useSearchParams } from 'react-router-dom';

// UI Components
import { Button } from '../../../shared/ui/Button';
import { TableContainer, THead, Th, TBody, Tr, Td } from '../../../shared/ui/TableLayout';
import { SearchSelect, type SelectOption } from '../../../shared/ui/SearchSelect';
import { toast } from '../../../shared/ui/ToastContext';

// Hooks & APIs
import { useRoleCheck } from '../../../hooks/useRoleCheck';
import { useGetBusDropDown } from '../../../api_services/transport_api/busApi';
import {
    useGetAllDailyTripLogsInfinite,
    useDeleteDailyTripLog,
    type IDailyTripLog
} from '../../../api_services/transport_api/dailyTripLogApi';
import DailyTripLogModal from './DailyTripLogModal';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import useDebounce from '../../../hooks/useDebounce';

export default function DailyTripLogMain() {
    // --- Global State ---
    const { schoolId } = useSelector((state: RootState) => state.auth);
    // const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    // Remembers which `trip` id we've already auto-opened, so closing the modal
    // manually doesn't just pop it right back open on the next render.
    const autoOpenedTripRef = useRef<string | null>(null);


    // --- Local Filter State ---
    const [filters, setFilters] = useState({
        busId: '',
        search: '',
        fromDate: '',
        toDate: '',
        minKmRun: 0,
        maxKmRun: 10000,          // adjust ceiling to realistic daily km range
        minOpeningOdometer: 0,
        maxOpeningOdometer: 2000000, // adjust ceiling to realistic vehicle odometer range
        minClosingOdometer: 0,
        maxClosingOdometer: 2000000,
    });

    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<any>(null);

    // --- Permissions ---
    const { isParent, isPrincipal, isVicePrincipal, isCorrespondent, isAdmin, isTeacher } = useRoleCheck();
    const canCreate = !isParent && !isPrincipal && !isVicePrincipal;
    const canDelete = isCorrespondent || isAdmin || isTeacher;
    const canEdit = !isPrincipal && !isVicePrincipal;

    // --- API Hooks ---
    // 1. Fetch Buses for the Filter Dropdown
    const { data: busesData, isLoading: isBusesLoading } = useGetBusDropDown({ schoolId: schoolId! });
    const busOptions: SelectOption[] = React.useMemo(() => {
        const busesList = Array.isArray(busesData) ? busesData : (busesData?.data || []);
        return busesList.map((bus: any) => ({
            label: `${bus.registrationNo} ${bus.busNumber ? `(${bus.busNumber})` : ''}`,
            value: bus._id
        }));
    }, [busesData]);

    const debouncedFilters = useDebounce(filters, 500);


    // 2. Fetch Infinite Trip Logs
    const {
        data,
        isLoading,
        isError,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage
    } = useGetAllDailyTripLogsInfinite({
        schoolId: schoolId!,
        ...debouncedFilters,
        limit: 30,
    });

    const deleteLogMutation = useDeleteDailyTripLog();


    // --- Data Processing ---
    // Flatten the infinite pages array into a single list of logs
    const tripLogs = data?.pages?.flatMap((page: any) => page?.data || []) || [];


    useEffect(() => {
        const tripParam = searchParams.get("trip");
        if (!tripParam) return;
        if (autoOpenedTripRef.current === tripParam) return; // already handled, user may have closed it

        const match = tripLogs.find((log: any) => log._id === tripParam);
        if (match) {
            openViewForm(match);
            autoOpenedTripRef.current = tripParam;
        } else if (!isLoading && !isFetchingNextPage && hasNextPage) {
            // not in what's loaded yet under the current filters — keep paging until found
            fetchNextPage();
        } else if (!isLoading && !hasNextPage) {
            // exhausted every page under the current filters and still no match —
            // open with just the id so the modal can fetch the rest itself via logId
            openViewForm({ _id: tripParam });
            autoOpenedTripRef.current = tripParam;
        }
    }, [searchParams, tripLogs, isLoading, isFetchingNextPage, hasNextPage]);

    // --- Handlers ---
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        if (scrollHeight - scrollTop <= clientHeight + 50) {
            if (hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
            }
        }
    };

    const handleFilterChange = (key: keyof typeof filters, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const clearFilters = () => {
        setFilters({
            busId: '',
            search: '',
            fromDate: '',
            toDate: '',
            minKmRun: 0,
            maxKmRun: 500,          // adjust ceiling to realistic daily km range
            minOpeningOdometer: 0,
            maxOpeningOdometer: 200000, // adjust ceiling to realistic vehicle odometer range
            minClosingOdometer: 0,
            maxClosingOdometer: 200000,
        });
    };

    // Update your handlers:
    const openCreateForm = () => {
        setSelectedLog(null); // Null triggers Create Mode
        setIsFormOpen(true);
    };

    const openViewForm = (log: any) => {
        setSelectedLog(log); // Object triggers View Mode
        setIsFormOpen(true);
    };

    // const openEditForm = (log: any) => {
    //     // Will be connected to DailyTripLogCreateModel shortly
    //     toast.info("Edit Trip Log Module Opening Soon");
    // };

    const handleDelete = async (id: string, date: string) => {
        if (window.confirm(`Are you sure you want to delete the trip log for ${new Date(date).toLocaleDateString()}?`)) {
            try {
                await deleteLogMutation.mutateAsync(id);
                toast.success("Trip Log Deleted Successfully!");
            } catch (error: any) {
                toast.error(error.message || "Failed to delete log");
            }
        }
    };

    const isChild = location.pathname.includes("single") || location.pathname.includes("profile");
    if (isChild) {
        return <Outlet />;
    }

    return (
        <div className="w-full h-full flex flex-col p-2 space-y-4 overflow-hidden">

            {/* --- Header Section --- */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2">
                <div>
                    <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-route text-primary"></i>
                        Daily Trip Logs
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">Track opening and closing odometer readings for every school bus.</p>
                </div>

                {/* Mobile Filter Toggle & Create Action */}
                <div className='flex gap-2 justify-between items-center'>
                    <div className="w-full sm:w-auto lg:hidden">
                        <Button variant="outline" className="w-full justify-center" leftIcon="fas fa-filter" onClick={() => setIsMobileFilterOpen(true)}>
                            Filters
                        </Button>
                    </div>

                    {canCreate && (
                        <div className="block">
                            <Button onClick={openCreateForm} leftIcon="fas fa-plus" variant="primary">
                                <span className='hidden md:block'>Log Trip</span>
                                <span className='block md:hidden'>Log</span>
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* --- Main Content Layout (Responsive 30% Filters / 70% Table) --- */}
            <div className="flex-1 flex flex-col lg:flex-row gap-4 h-[calc(100%-80px)] relative">

                {/* MOBILE OVERLAY */}
                {isMobileFilterOpen && (
                    <div className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm transition-opacity" onClick={() => setIsMobileFilterOpen(false)} />
                )}

                {/* LEFT PANEL: Filters (30%) */}
                <div className={`
                    fixed inset-y-0 left-0 z-50 w-[210px] bg-surface border border-border rounded-xl !p-3 flex flex-col gap-5 shadow-2xl transition-transform duration-300 ease-in-out
                    lg:static lg:w-[30%] lg:min-w-[210px] lg:max-w-[310px] lg:shrink-0 lg:rounded-xl lg:shadow-sm lg:translate-x-0 lg:border lg:z-auto
                    ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
                    overflow-y-auto custom-scrollbar
                `}>
                    <div className="flex items-center justify-between lg:block border-b border-border pb-2">
                        <h3 className="font-semibold text-foreground flex items-center gap-2">
                            <i className="fas fa-filter text-muted"></i> Log Filters
                        </h3>
                        <button className="lg:hidden text-muted" onClick={() => setIsMobileFilterOpen(false)}>
                            <i className="fas fa-xmark"></i>
                        </button>
                    </div>

                    <div className="space-y-4">
                        {/* Bus filter - same as fuel logs */}
                        <SearchSelect
                            label="Filter by Bus"
                            options={busOptions}
                            value={filters.busId}
                            onChange={(opt) => handleFilterChange('busId', String(opt.value))}
                            placeholder={isBusesLoading ? "Loading buses..." : "Select Bus..."}
                        />

                        {/* Search: dailyLogNo / notes */}
                        <div>
                            <label className="text-sm font-medium text-foreground mb-1 block">Search</label>
                            <input
                                type="text"
                                value={filters.search}
                                onChange={(e) => handleFilterChange('search', e.target.value)}
                                placeholder="Log no, notes..."
                                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                            />
                        </div>

                        {/* Date range */}
                        <div>
                            <label className="text-sm font-medium text-foreground mb-1 block">Date Range</label>
                            <div className="flex gap-2">
                                <input type="date" value={filters.fromDate} onChange={(e) => handleFilterChange('fromDate', e.target.value)}
                                    className="w-1/2 px-2 py-2 rounded-lg border border-border bg-background text-sm" />
                                <input type="date" value={filters.toDate} onChange={(e) => handleFilterChange('toDate', e.target.value)}
                                    className="w-1/2 px-2 py-2 rounded-lg border border-border bg-background text-sm" />
                            </div>
                        </div>

                        {/* KM Run slider */}
                        <div>
                            <label className="text-sm font-medium text-foreground mb-2 block">
                                KM Run: {filters.minKmRun} - {filters.maxKmRun} km
                            </label>
                            <Slider
                                range
                                min={0}
                                max={500}
                                step={5}
                                value={[filters.minKmRun, filters.maxKmRun]}
                                onChange={(value) => {
                                    const [min, max] = value as number[];
                                    setFilters((prev) => ({ ...prev, minKmRun: min, maxKmRun: max }));
                                }}
                                styles={{
                                    track: { backgroundColor: 'var(--brand-blue, #1d4ed8)' },
                                    handle: { borderColor: 'var(--brand-blue, #1d4ed8)', opacity: 1 },
                                }}
                            />
                        </div>

                        {/* Opening Odometer slider */}
                        <div>
                            <label className="text-sm font-medium text-foreground mb-2 block">
                                Opening Odometer: {filters.minOpeningOdometer} - {filters.maxOpeningOdometer}
                            </label>
                            <Slider
                                range
                                min={0}
                                max={200000}
                                step={500}
                                value={[filters.minOpeningOdometer, filters.maxOpeningOdometer]}
                                onChange={(value) => {
                                    const [min, max] = value as number[];
                                    setFilters((prev) => ({ ...prev, minOpeningOdometer: min, maxOpeningOdometer: max }));
                                }}
                                styles={{
                                    track: { backgroundColor: 'var(--brand-blue, #1d4ed8)' },
                                    handle: { borderColor: 'var(--brand-blue, #1d4ed8)', opacity: 1 },
                                }}
                            />
                        </div>

                        {/* Closing Odometer slider */}
                        <div>
                            <label className="text-sm font-medium text-foreground mb-2 block">
                                Closing Odometer: {filters.minClosingOdometer} - {filters.maxClosingOdometer}
                            </label>
                            <Slider
                                range
                                min={0}
                                max={200000}
                                step={500}
                                value={[filters.minClosingOdometer, filters.maxClosingOdometer]}
                                onChange={(value) => {
                                    const [min, max] = value as number[];
                                    setFilters((prev) => ({ ...prev, minClosingOdometer: min, maxClosingOdometer: max }));
                                }}
                                styles={{
                                    track: { backgroundColor: 'var(--brand-blue, #1d4ed8)' },
                                    handle: { borderColor: 'var(--brand-blue, #1d4ed8)', opacity: 1 },
                                }}
                            />
                        </div>
                    </div>

                    <div className="mt-auto pt-4 border-t border-border">
                        <Button variant="outline" className="w-full" onClick={clearFilters}>Clear Filters</Button>
                        <Button variant="primary" className="w-full lg:hidden mt-2" onClick={() => setIsMobileFilterOpen(false)}>Apply</Button>
                    </div>
                </div>

                {/* RIGHT PANEL: Data Table (70%) */}
                <div className="flex-1 bg-surface border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                    <TableContainer className="h-full overflow-y-auto" onScroll={handleScroll}>
                        <THead className="sticky top-0 z-10 bg-background after:absolute after:bottom-0 after:left-0 after:right-0">
                            <tr>
                                <Th className="w-16 text-center">S.No</Th>
                                <Th>Date</Th>
                                <Th>Ref No</Th>
                                <Th>Driver</Th>
                                <Th>Bus Details</Th>
                                {/* <Th>Opening (km)</Th>
                                <Th>Closing (km)</Th> */}


                                {/* <Th>Odometer (km)</Th> */}

                                <Th>
                                    <div className="flex flex-col items-center leading-tight">
                                        <span>Odometer (km)</span>
                                        <span className="text-[10px] font-medium  text-muted mt-0.5">Start → End</span>
                                    </div>
                                </Th>
                                {/* <Th>Distance Run</Th> */}
                                <Th className="text-center">Actions</Th>
                            </tr>
                        </THead>
                        <TBody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <i className="fas fa-circle-notch fa-spin text-primary text-3xl mb-4"></i>
                                            <p className="text-muted text-sm font-medium">Loading trip logs...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="bg-danger/10 border border-danger/20 rounded-xl p-6 mx-auto max-w-md">
                                            <p className="text-danger font-medium">Failed to load trip logs. Please try again.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : tripLogs.length > 0 ? (
                                <>
                                    {tripLogs.map((log: IDailyTripLog, index: number) => {
                                        // const runDistance = log.closingOdometer ? (log.closingOdometer - log.openingOdometer) : null;
                                        // const runDistance = log.closingOdometer ? Number((log.closingOdometer - log.openingOdometer).toFixed(2)) : null;

                                        return (
                                            <Tr key={log._id} className="group hover:bg-background/50 transition-colors">
                                                <Td className="text-center font-medium text-muted">
                                                    {index + 1}
                                                </Td>

                                                {/* Date */}
                                                {/* <Td>
                                                    <p className="font-semibold text-foreground">
                                                        {new Date(log.date).toLocaleDateString('en-IN', {
                                                            day: '2-digit', month: 'short', year: 'numeric'
                                                        })}
                                                    </p>
                                                </Td> */}


                                                <Td>
                                                    <p className="font-semibold text-foreground">
                                                        {new Date(log.date).toLocaleDateString('en-IN', {
                                                            day: '2-digit', month: 'short', year: 'numeric'
                                                        })}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {new Date(log.date).toLocaleTimeString('en-IN', {
                                                            hour: '2-digit', minute: '2-digit'
                                                        })}
                                                    </p>
                                                </Td>

                                                <Td>
                                                    <p className="font-semibold text-foreground">
                                                        {log.dailyLogNo}
                                                    </p>
                                                </Td>

                                                {/* <Td>
                                                    <p className="font-semibold text-foreground">
                                                        {log?.driverId?.userName}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Ph: {log?.driverId?.phoneNo}
                                                    </p>
                                                </Td> */}


                                                <Td>
                                                    <div className="flex items-center gap-2.5">
                                                        {log?.driverId?.profileImage?.url ? (
                                                            <img
                                                                src={log.driverId.profileImage.url}
                                                                alt={log?.driverId?.userName || 'Driver'}
                                                                className="w-8 h-8 rounded-full object-cover shrink-0 border border-border"
                                                            />
                                                        ) : (
                                                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                                <span className="text-primary text-xs font-semibold">
                                                                    {log?.driverId?.userName?.charAt(0)?.toUpperCase() || '?'}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div>
                                                            <p className="font-semibold text-foreground leading-tight">
                                                                {log?.driverId?.userName}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                                Ph: {log?.driverId?.phoneNo}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </Td>

                                                {/* Bus Details */}
                                                <Td>
                                                    <p className="font-semibold text-foreground">
                                                        {log.busId?.registrationNo || 'N/A'}
                                                    </p>
                                                    <p className="text-xs text-muted">
                                                        {log.busId?.busNumber ? `ID: ${log.busId.busNumber}` : 'No ID'}
                                                    </p>
                                                </Td>

                                                {/* <Td className='text-center'>
                                                    <span className="font-mono text-sm  bg-surface border border-border px-2 py-1 rounded">
                                                        {log.openingOdometer || "N/A"}
                                                    </span>
                                                </Td>

                                                <Td>
                                                    {log.closingOdometer ? (
                                                        <span className="font-mono text-sm bg-surface border border-border px-2 py-1 rounded">
                                                            {log.closingOdometer}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-warning bg-warning/10 px-2 py-1 rounded border border-warning/20">Pending</span>
                                                    )}
                                                </Td> */}

                                                <Td className='text-center'>
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <span className="font-mono text-sm bg-surface border border-border px-2 py-1 rounded">
                                                            {log.openingOdometer || "N/A"}
                                                        </span>
                                                        <span className="text-xs text-muted">→</span>
                                                        {log.closingOdometer ? (
                                                            <span className="font-mono text-sm bg-surface border border-border px-2 py-1 rounded">
                                                                {log.closingOdometer}
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs text-warning bg-warning/10 px-2 py-1 rounded border border-warning/20">
                                                                Pending
                                                            </span>
                                                        )}
                                                    </div>
                                                </Td>


                                                {/* Actions */}
                                                <Td className="text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {canEdit && (
                                                            <Button variant="ghost" size="icon" onClick={() => openViewForm(log)} title="Edit Trip Log">
                                                                <i className="fas fa-eye"></i>
                                                            </Button>
                                                        )}
                                                        {canDelete && (
                                                            <Button
                                                                variant="danger"
                                                                size={deleteLogMutation.isPending ? "sm" : "icon"}
                                                                className="hover:text-danger hover:bg-danger/10 text-danger"
                                                                onClick={() => handleDelete(log._id, log.date)}
                                                                isLoading={deleteLogMutation.isPending && deleteLogMutation.variables === log._id}
                                                                title="Delete Trip Log"
                                                            >
                                                                <i className="fas fa-trash"></i>
                                                            </Button>
                                                        )}
                                                    </div>
                                                </Td>
                                            </Tr>
                                        );
                                    })}

                                    {/* Infinite Scroll Loading Indicator */}
                                    {isFetchingNextPage && (
                                        <tr>
                                            <td colSpan={7} className="py-6 text-center">
                                                <i className="fas fa-circle-notch fa-spin text-primary text-xl"></i>
                                                <p className="text-xs text-muted mt-2">Loading older logs...</p>
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ) : (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mb-4 text-muted text-2xl shadow-sm">
                                                <i className="fas fa-clipboard-list"></i>
                                            </div>
                                            <h3 className="text-lg font-medium text-foreground mb-2">No Trip Logs Found</h3>
                                            <p className="text-muted text-sm max-w-md">
                                                Adjust your filters or log a new trip to see data here.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </TBody>
                    </TableContainer>
                </div>
            </div>


            {/* <DailyTripLogModal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                logData={selectedLog}
                logId={selectedLog?._id}
                tripLogs={tripLogs} // <-- ADD THIS LINE
            /> */}

                        <DailyTripLogModal
                isOpen={isFormOpen}
                onClose={() => {
                    setIsFormOpen(false);
                    if (searchParams.get("trip")) {
                        searchParams.delete("trip");
                        setSearchParams(searchParams, { replace: true });
                    }
                }}
                logData={selectedLog}
                logId={selectedLog?._id}
                tripLogs={tripLogs}
            />

        </div>
    );
}