import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../features/store/store';

// UI Components
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { SideModal } from '../../../shared/ui/SideModal';
import { SearchSelect } from '../../../shared/ui/SearchSelect';
import { toast } from '../../../shared/ui/ToastContext';

// API Hooks (Adjust import paths based on your structure)
import {
    useCreateDailyTripLog,
    useGetDailyTripLogById,
    useUpdateDailyTripLog
} from '../../../api_services/transport_api/dailyTripLogApi';
import { useGetBusDropDown } from '../../../api_services/transport_api/busApi';
import { useLiveBusLocation } from '../../../api_services/transport_api/locationLogApi';
import LiveBusTrackingMap from '../busTracker_pages/LiveBusTrackingMap';
import TripRouteHistoryMap from '../busTracker_pages/TripRouteHistoryMap';
import { useRoleCheck } from '../../../hooks/useRoleCheck';
import TripRouteHistoryPlayerMap from '../busTracker_pages/TripRouteHistoryPlayerMap';
import { useNavigate } from 'react-router-dom';
import { useGetBusAssignedStudents } from '../../../api_services/student_api/studentMainApi';

interface DailyTripLogModalProps {
    isOpen: boolean;
    onClose: () => void;
    logData?: any | null; // Null means Create Mode, Object means View/Edit Mode
    logId: any
    tripLogs?: any[]; // <-- ADD THIS

}

export default function DailyTripLogModal({ isOpen, onClose, logData, logId, tripLogs }: DailyTripLogModalProps) {
    const navigate = useNavigate()
    const { schoolId } = useSelector((state: RootState) => state.auth);


    // --- Permissions ---
    const { isPrincipal, isVicePrincipal, isCorrespondent, isAdmin, } = useRoleCheck();
    const canShowRouteTrackHistory = isPrincipal || isVicePrincipal || isCorrespondent || isAdmin

    // --- API Hooks ---
    const createLogMutation = useCreateDailyTripLog();
    const updateLogMutation = useUpdateDailyTripLog();

    // Fetch and format bus dropdown data
    const { data: busesData } = useGetBusDropDown({ schoolId: schoolId! });
    const busOptions = React.useMemo(() => {
        const busesList = Array.isArray(busesData) ? busesData : (busesData?.data || []);
        return busesList.map((bus: any) => ({
            label: `${bus.registrationNo} ${bus.busNumber ? `(${bus.busNumber})` : ''}`,
            value: bus._id
        }));
    }, [busesData]);

    // --- State Setup ---
    const initialFormState = {
        busId: '',
        date: new Date().toISOString().split('T')[0], // Default to today
        openingOdometer: '',
        closingOdometer: '',
        notes: ''
    };

    // Fetch fresh data if logId is provided
    const { data: fetchedLog, isLoading: isFetchingLog } = useGetDailyTripLogById(logId || undefined);

    // Determine the actual data to use (prefer fresh fetched data, fallback to passed logData)
    const actualLogData = fetchedLog || logData;


    // busId for the live-location check (resolve populated vs raw id, same pattern used elsewhere in this file)
    const resolvedBusId = actualLogData?.busId?._id || actualLogData?.busId;

    // only query once we actually have a bus to check, and only in view mode (logId exists)
    const { data: liveLocationData } = useLiveBusLocation(resolvedBusId, !!logId && !!resolvedBusId);

    // the trip is "live" for THIS specific log only if the ongoing trip's id matches this log's id
    const isThisTripLive = liveLocationData?.ongoing && liveLocationData?.tripId === logId;


    // const [formData, setFormData] = useState(initialFormState);
    // const [isEditMode, setIsEditMode] = useState(false);
    // const [showDriverImagePopup, setShowDriverImagePopup] = useState(false);

    const [formData, setFormData] = useState(initialFormState);
    const [isEditMode, setIsEditMode] = useState(false);
    const [showDriverImagePopup, setShowDriverImagePopup] = useState(false);
    const [showStudentsModal, setShowStudentsModal] = useState(false);

    // students travelling in the assigned bus — fetched only once the "Show Students List" popup is opened
    const { data: busStudentsData, isLoading: isLoadingBusStudents } = useGetBusAssignedStudents(
        resolvedBusId,
        showStudentsModal && !!resolvedBusId
    );


    // --- Initialize Form on Open ---
    useEffect(() => {
        if (isOpen) {
            if (logId && actualLogData) {
                // View Mode for existing record
                setFormData({
                    busId: actualLogData?.busId?._id || actualLogData?.busId || '',
                    date: actualLogData.date ? new Date(actualLogData.date).toISOString().split('T')[0] : '',
                    openingOdometer: actualLogData.openingOdometer?.toString() || '',
                    closingOdometer: actualLogData.closingOdometer?.toString() || '',
                    notes: actualLogData.notes || ''
                });
                setIsEditMode(false); // Default to View mode
            } else if (!logId) {
                // Create Mode
                setFormData(initialFormState);
                setIsEditMode(true); // Must be edit mode to create
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, logData]);


    // --- Auto-fill Opening Odometer on Bus Selection ---
    useEffect(() => {
        // Only run this in Create Mode when a bus is actually selected
        if (isOpen && isEditMode && !logId && formData.busId && tripLogs && tripLogs.length > 0) {

            // Find the most recent log for this specific bus. 
            // (Assuming your tripLogs from the API are already sorted newest to oldest)
            const latestLogForBus = tripLogs.find((log: any) =>
                (log.busId?._id === formData.busId) || (log.busId === formData.busId)
            );

            if (latestLogForBus && latestLogForBus.closingOdometer) {
                setFormData(prev => ({
                    ...prev,
                    openingOdometer: latestLogForBus.closingOdometer.toString()
                }));
            } else {
                // If the bus has no previous trips, leave it blank for manual entry
                setFormData(prev => ({
                    ...prev,
                    openingOdometer: ''
                }));
            }
        }
    }, [formData.busId, isEditMode, logId, isOpen, tripLogs]);

    // --- Handlers ---
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSelectChange = (key: string, value: string) => {
        setFormData(prev => ({ ...prev, [key]: value }));
    };

    const handleCancel = () => {
        if (!logData) {
            onClose(); // If creating, just close
        } else {
            // If editing, revert changes and return to view mode
            setFormData({
                busId: actualLogData.busId?._id || actualLogData.busId || '',
                date: actualLogData.date ? new Date(actualLogData.date).toISOString().split('T')[0] : '',
                openingOdometer: actualLogData.openingOdometer?.toString() || '',
                closingOdometer: actualLogData.closingOdometer?.toString() || '',
                notes: actualLogData.notes || ''
            });
            setIsEditMode(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            // Base Mandatory Validations (Both Create & Update)
            if (!formData.busId) {
                toast.error("Please select a Bus.");
                return;
            }
            if (!formData.date) {
                toast.error("Date is mandatory.");
                return;
            }



            // Create-Specific Mandatory Validations
            if (!logId) {
                if (!formData.openingOdometer || !formData.closingOdometer) {
                    toast.error("Opening and Closing odometers are mandatory for a new log.");
                    return;
                }
            }

            // Prepare Payload (Only send fields that have values to support backend update logic)
            const payload: any = { schoolId };
            if (formData.busId) payload.busId = formData.busId;
            if (formData.date) payload.date = formData.date;
            if (formData.openingOdometer) payload.openingOdometer = Number(formData.openingOdometer);
            if (formData.closingOdometer) payload.closingOdometer = Number(formData.closingOdometer);
            if (formData.notes !== undefined) payload.notes = formData.notes;

            if (logId) {
                // Update API
                await updateLogMutation.mutateAsync({ id: logId, payload });
                toast.success("Trip Log Updated Successfully!");
                setIsEditMode(false); // Switch back to view mode after update

            } else {
                // Create API
                await createLogMutation.mutateAsync(payload);
                toast.success("Trip Log Created Successfully!");
                onClose();
            }

        } catch (error: any) {
            toast.error(error.message || "Operation Failed.");
        }
    };

    const isPending = createLogMutation.isPending || updateLogMutation.isPending;
    const title = !logData ? "Create Daily Trip Log" : isEditMode ? "Edit Trip Log" : "Trip Log Details";

    return (
        <>
            <SideModal isOpen={isOpen} onClose={onClose} title={title}
                width="w-full sm:w-[500px] md:w-[650px] lg:w-[750px]"
                actions={
                    (logData && !isEditMode && !isFetchingLog) ? <Button type="button" variant="primary" leftIcon="fas fa-edit" onClick={() => setIsEditMode(true)}>
                        Edit Details
                    </Button>
                        : <></>
                }
            >

                {isFetchingLog ? (
                    <div className="flex flex-col items-center justify-center h-full space-y-3">
                        <i className="fas fa-spinner fa-spin text-primary text-3xl"></i>
                        <p className="text-muted text-sm font-medium">Fetching Trip Details...</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col h-full space-y-6">

                        {/* Scrollable Content Area */}
                        <div className="space-y-6 overflow-y-auto custom-scrollbar sm:pr-2 flex-1 pb-4 mt-2">


                            <div className="bg-surface/50 p-3 sm:p-5 rounded-xl border border-border/50 space-y-5">
                               {/* <h4 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                                    <i className="fas fa-route text-muted"></i> Trip Information
                                </h4> */}

                                <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                        <i className="fas fa-route text-muted"></i> Trip Information
                                    </h4>
                                    {resolvedBusId && (
                                        <Button
                                            type="button"
                                            onClick={() => setShowStudentsModal(true)}
                                            leftIcon="fas fa-user-graduate"
                                        >
                                            Show Students List
                                            <span className="inline-flex items-center ml-2 justify-center rounded-full bg-surface text-primary px-2 py-0.5 text-[11px] font-bold">
                                                {busStudentsData?.totalStudents ?? 0}
                                            </span>
                                        </Button>
                                    )}
                                </div>

                                {/* <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5"> */}
                                <div className={`grid grid-cols-1 gap-x-6 gap-y-5 ${isEditMode ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>

                                    {/* Daily Log No — system-generated, never editable */}
                                    <InfoField label="Daily Log No" isEdit={false}>
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                <i className="fas fa-hashtag text-primary text-xs"></i>
                                            </div>
                                            <p className="font-medium text-foreground leading-tight">
                                                {actualLogData?.dailyLogNo || logData?.dailyLogNo || '—'}
                                            </p>
                                        </div>
                                    </InfoField>

                                    {/* Bus ID */}
                                    <InfoField label="Assigned Bus" isEdit={isEditMode}>
                                        {isEditMode ? (
                                            <SearchSelect
                                                options={busOptions}
                                                value={formData.busId}
                                                onChange={(opt) => handleSelectChange('busId', String(opt.value))}
                                                placeholder="Search & Select Bus..."
                                            />
                                        ) : (
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                        <i className="fas fa-bus text-primary text-xs"></i>
                                                    </div>
                                                    <p className="font-medium text-foreground leading-tight">
                                                        {logData?.busId?.registrationNo || busOptions.find((opt: any) => opt.value === formData.busId)?.label || 'Unknown Bus'}
                                                    </p>
                                                </div>
                                                {logData?.busId?._id && (
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`../bus/single/${logData.busId._id}`)}
                                                        title="View bus profile"
                                                        className="w-7 h-7 cursor-pointer shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors"
                                                    >
                                                        <i className="fas fa-arrow-up-right-from-square text-[10px]"></i>
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </InfoField>




                                    {!isEditMode && actualLogData?.driverId && (
                                        <InfoField label="Driver" isEdit={false}>
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex items-center gap-3">
                                                    {actualLogData.driverId?.profileImage?.url ? (
                                                        <img
                                                            src={actualLogData.driverId.profileImage.url}
                                                            alt={actualLogData.driverId?.userName || 'Driver'}
                                                            onClick={() => setShowDriverImagePopup(true)}
                                                            className="w-12 h-12 rounded-full object-cover shrink-0 border border-border cursor-pointer hover:opacity-90 transition-opacity"
                                                        />
                                                    ) : (
                                                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                            <span className="text-primary text-base font-semibold">
                                                                {actualLogData.driverId?.userName?.charAt(0)?.toUpperCase() || '?'}
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="font-medium text-foreground leading-tight">
                                                            {actualLogData.driverId?.userName}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                            <i className="fas fa-phone text-[10px]"></i>
                                                            {actualLogData.driverId?.phoneNo || 'N/A'}
                                                        </p>
                                                    </div>
                                                </div>
                                                {actualLogData.driverId?._id && (
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`../driver/single/${actualLogData.driverId._id}`)}
                                                        title="View driver profile"
                                                        className="w-7 h-7 cursor-pointer shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors"
                                                    >
                                                        <i className="fas fa-arrow-up-right-from-square text-[10px]"></i>
                                                    </button>
                                                )}
                                            </div>
                                        </InfoField>
                                    )}

                                    {/* Date */}
                                    <InfoField label="Trip Date" isEdit={isEditMode}>
                                        {isEditMode ? (
                                            <Input
                                                id="date"
                                                type="date"
                                                value={formData.date}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        ) : (
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                    <i className="fas fa-calendar-day text-primary text-xs"></i>
                                                </div>
                                                <div>
                                                    <p className="font-medium text-foreground leading-tight">
                                                        {formData.date ? new Date(formData.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                        <i className="fas fa-clock text-[10px]"></i>
                                                        {actualLogData?.date ? new Date(actualLogData.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </InfoField>

                                    {/* Trip Start → End time (view mode only — these are GPS/system-logged, not editable fields) */}
                                    {!isEditMode && (
                                        <InfoField label="Trip Started → Ended" isEdit={false}>
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                    <i className="fas fa-stopwatch text-primary text-xs"></i>
                                                </div>
                                                <p className="font-medium text-foreground leading-tight">
                                                    {actualLogData?.tripStartedAt
                                                        ? new Date(actualLogData.tripStartedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                                                        : '—'}
                                                    <span className="text-muted mx-1">→</span>
                                                    {actualLogData?.tripEndedAt
                                                        ? new Date(actualLogData.tripEndedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                                                        : <span className="text-warning italic text-xs">Ongoing</span>}
                                                </p>
                                            </div>
                                        </InfoField>
                                    )}

                                    {/* Opening Odometer */}
                                    {isEditMode ? (
                                        <InfoField label="Opening Odometer (km) *" isEdit={isEditMode}>
                                            <Input
                                                id="openingOdometer"
                                                type="number"
                                                placeholder="e.g. 12500"
                                                value={formData.openingOdometer}
                                                onChange={handleInputChange}
                                                required={!logData}
                                            />
                                        </InfoField>
                                    ) : null}

                                    {/* Closing Odometer */}
                                    {isEditMode ? (
                                        <InfoField label="Closing Odometer (km) *" isEdit={isEditMode}>
                                            <Input
                                                id="closingOdometer"
                                                type="number"
                                                placeholder="e.g. 12650"
                                                value={formData.closingOdometer}
                                                onChange={handleInputChange}
                                                required={!logData}
                                            />
                                        </InfoField>
                                    ) : (
                                        <InfoField label="Opening → Closing (km)" isEdit={false}>
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                    <i className="fas fa-arrow-right-arrow-left text-primary text-xs"></i>
                                                </div>
                                                <p className="font-mono font-medium text-foreground leading-tight">
                                                    {formData.openingOdometer || 'N/A'}
                                                    <span className="text-muted mx-1">→</span>
                                                    {formData.closingOdometer || <span className="text-warning italic">Pending</span>}
                                                </p>
                                            </div>
                                        </InfoField>
                                    )}


                                    {!isEditMode && (
                                        <div className="sm:col-span-3 grid grid-cols-3 divide-x divide-border border border-border/60 rounded-xl overflow-hidden bg-background">
                                            <div className="p-3.5 flex flex-col items-center text-center gap-1">
                                                <i className="fas fa-gauge-high text-success text-base"></i>
                                                <label className="text-[10px] font-semibold text-muted uppercase tracking-wide">Odometer (Manual)</label>
                                                <p className="font-bold text-success text-sm">
                                                    {actualLogData?.kmRun !== undefined && actualLogData?.kmRun !== null
                                                        ? `${actualLogData.kmRun} km`
                                                        : <span className="text-xs text-muted font-normal">-</span>}
                                                </p>
                                            </div>
                                            <div className="p-3.5 flex flex-col items-center text-center gap-1">
                                                <i className={`fas fa-satellite-dish text-base ${actualLogData?.kmDiscrepancyFlag ? "text-warning" : "text-primary"}`}></i>
                                                <label className="text-[10px] font-semibold text-muted uppercase tracking-wide">GPS Tracked</label>
                                                <p className={`font-bold text-sm ${actualLogData?.kmDiscrepancyFlag ? "text-warning" : "text-foreground"}`}>
                                                    {Number(actualLogData?.trackedKm ?? 0).toFixed(2)} km
                                                </p>
                                            </div>
                                            <div className="p-3.5 flex flex-col items-center text-center gap-1">
                                                <i className={`fas ${actualLogData?.kmDiscrepancyFlag ? 'fa-triangle-exclamation text-warning' : 'fa-check-circle text-muted'} text-base`}></i>
                                                <label className="text-[10px] font-semibold text-muted uppercase tracking-wide">Difference</label>
                                                {actualLogData?.kmRun !== undefined && actualLogData?.kmRun !== null && actualLogData?.trackedKm !== undefined ? (
                                                    <p className={`font-bold text-sm ${actualLogData?.kmDiscrepancyFlag ? 'text-warning' : 'text-muted-foreground'}`}>
                                                        {(Number(actualLogData.kmRun) - Number(actualLogData.trackedKm)).toFixed(2)} km
                                                    </p>
                                                ) : (
                                                    <p className="text-xs text-muted font-normal">-</p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Students travelling in this bus */}
                                {/* {resolvedBusId && (
                                    <div className="mt-2">
                                        <Button
                                            type="button"
                                            onClick={() => setShowStudentsModal(true)}
                                            leftIcon='fas fa-user-graduate'
                                        >
                                            <i className="fas fa-user-graduate text-primary text-xs"></i>
                                            Show Students List
                                            <span className="inline-flex items-center ml-2 justify-center rounded-full  bg-surface text-primary px-2 py-0.5 text-[11px] font-bold">
                                                {busStudentsData?.totalStudents ?? 0}
                                            </span>
                                        </Button>
                                    </div>
                                )} */}

                                {/* Notes */}
                                <div className="mt-4">
                                    <InfoField label="Trip Notes / Remarks" isEdit={isEditMode}>
                                        {isEditMode ? (
                                            <textarea
                                                id="notes"
                                                rows={3}
                                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                                                placeholder="Enter any incidents or notes..."
                                                value={formData.notes}
                                                onChange={handleInputChange}
                                            />
                                        ) : (
                                            <p className="text-sm text-muted bg-background border border-border/50 p-3 rounded-lg min-h-[60px]">
                                                {formData.notes || <span className="italic opacity-60">No remarks provided.</span>}
                                            </p>
                                        )}
                                    </InfoField>
                                </div>


                                {/* Live tracking while ongoing, static route history once finished */}
                                {logId && isThisTripLive && canShowRouteTrackHistory && (
                                    <div className="mt-4">
                                        <label className="text-xs font-semibold text-muted uppercase tracking-wide mb-1.5 block">
                                            Live Trip Tracking
                                        </label>
                                        <div className="w-full rounded-xl border border-border overflow-hidden shadow-sm">
                                            <LiveBusTrackingMap
                                                tripId={logId}
                                                busId={resolvedBusId}
                                                schoolId={schoolId!}
                                            />
                                        </div>
                                    </div>
                                )}

                                {logId && !isThisTripLive && canShowRouteTrackHistory && (
                                    <div className="mt-4">
                                        <label className="text-xs font-semibold text-muted uppercase tracking-wide mb-1.5 block">
                                            Route Travelled
                                        </label>
                                        <div className="w-full rounded-xl border border-border overflow-hidden shadow-sm">
                                            <TripRouteHistoryMap
                                                tripId={logId}
                                                schoolId={schoolId!}
                                            />
                                        </div>
                                    </div>
                                )}

                                {logId && !isThisTripLive && canShowRouteTrackHistory && (
                                    <div className="mt-4">
                                        <label className="text-xs font-semibold text-muted uppercase tracking-wide mb-1.5 block">
                                            Route Travelled Player
                                        </label>
                                        <div className="w-full rounded-xl border border-border overflow-hidden shadow-sm">
                                            <TripRouteHistoryPlayerMap tripId={logId} schoolId={schoolId!} />
                                        </div>
                                    </div>
                                )}


                            </div>


                        </div>

                        {/* Fixed Footer */}
                        <div className="mt-auto pt-4 flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-border shrink-0 bg-background">
                            <Button type="button" variant="outline" onClick={isEditMode && logData ? handleCancel : onClose} className="w-full sm:w-auto">
                                {isEditMode && logData ? 'Cancel Edit' : 'Close'}
                            </Button>

                            {isEditMode && (
                                <Button
                                    type="submit"
                                    variant="primary"
                                    isLoading={isPending}
                                    className="w-full sm:w-auto"
                                >
                                    {logData ? 'Save Changes' : 'Create Trip Log'}
                                </Button>
                            )}
                        </div>
                    </form>
                )}
            </SideModal>

            {showDriverImagePopup && actualLogData?.driverId?.profileImage?.url && (
                <div
                    className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4"
                    onClick={() => setShowDriverImagePopup(false)}
                >
                    <button
                        type="button"
                        onClick={() => setShowDriverImagePopup(false)}
                        className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                    >
                        <i className="fas fa-times text-lg"></i>
                    </button>
                    <img
                        src={actualLogData.driverId.profileImage.url}
                        alt={actualLogData.driverId?.userName || 'Driver'}
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-[90vw] max-h-[85vh] rounded-xl object-contain shadow-2xl cursor-default"
                    />
                </div>
            )}


            {showDriverImagePopup && actualLogData?.driverId?.profileImage?.url && (
                <div
                    className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-4"
                    onClick={() => setShowDriverImagePopup(false)}
                >
                    <button
                        type="button"
                        onClick={() => setShowDriverImagePopup(false)}
                        className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                    >
                        <i className="fas fa-times text-lg"></i>
                    </button>
                    <img
                        src={actualLogData.driverId.profileImage.url}
                        alt={actualLogData.driverId?.userName || 'Driver'}
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-[90vw] max-h-[85vh] rounded-xl object-contain shadow-2xl cursor-default"
                    />
                </div>
            )}

            {showStudentsModal && (
                <div
                    className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-3 sm:p-6"
                    onClick={() => setShowStudentsModal(false)}
                >
                    <div
                        className="w-full max-w-3xl max-h-[85vh] bg-surface rounded-xl sm:rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-3.5 sm:px-6 py-3 sm:py-4 border-b border-border shrink-0 bg-gradient-to-r from-primary/5 to-transparent">
                            <div className="flex items-center gap-2.5 sm:gap-3">
                                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                    <i className="fas fa-user-graduate text-primary text-xs sm:text-sm"></i>
                                </div>
                                <div>
                                    <h3 className="text-xs sm:text-base font-semibold text-foreground">
                                        Students Travelling in this Bus
                                    </h3>
                                    <p className="text-[10px] sm:text-xs text-muted mt-0.5">
                                        {busStudentsData?.totalStudents ?? 0} student{(busStudentsData?.totalStudents ?? 0) === 1 ? '' : 's'} assigned
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowStudentsModal(false)}
                                className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full hover:bg-background flex items-center justify-center text-muted transition-colors"
                            >
                                <i className="fas fa-times text-sm"></i>
                            </button>
                        </div>

                        {/* Body */}
                        {/* <div className="relative flex-1 overflow-hidden"> */}
                        {/* <div className="relative flex-1 min-h-0 overflow-hidden"> */}
                        <div className="overflow-auto flex-1 custom-scrollbar">

                            {/* <div className="overflow-auto h-full custom-scrollbar"> */}
                            {isLoadingBusStudents ? (
                                <div className="flex flex-col items-center justify-center py-10 gap-2">
                                    <i className="fas fa-spinner fa-spin text-primary text-xl"></i>
                                    <p className="text-xs text-muted">Loading students...</p>
                                </div>
                            ) : !busStudentsData?.students?.length ? (
                                <div className="flex flex-col items-center justify-center py-10 gap-2">
                                    <i className="fas fa-user-slash text-muted text-xl"></i>
                                    <p className="text-xs sm:text-sm text-muted italic">No students are assigned to this bus.</p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse">
                                    <thead className="sticky top-0 bg-surface z-10 shadow-sm">
                                        <tr>
                                            <th className="px-2.5 sm:px-4 py-2.5 text-[9px] sm:text-xs font-bold text-muted uppercase tracking-wide whitespace-nowrap">Name</th>
                                            <th className="px-2.5 sm:px-4 py-2.5 text-[9px] sm:text-xs font-bold text-muted uppercase tracking-wide whitespace-nowrap">Class</th>
                                            <th className="px-2.5 sm:px-4 py-2.5 text-[9px] sm:text-xs font-bold text-muted uppercase tracking-wide whitespace-nowrap">Sec</th>
                                            <th className="px-2.5 sm:px-4 py-2.5 text-[9px] sm:text-xs font-bold text-muted uppercase tracking-wide whitespace-nowrap">Father</th>
                                            <th className="px-2.5 sm:px-4 py-2.5 text-[9px] sm:text-xs font-bold text-muted uppercase tracking-wide whitespace-nowrap">Mother</th>
                                            <th className="px-2.5 sm:px-4 py-2.5 text-[9px] sm:text-xs font-bold text-muted uppercase tracking-wide whitespace-nowrap">Phone</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {busStudentsData?.students?.map((s, i) => (
                                            <tr
                                                key={s.studentId}
                                                className={`border-t border-border/50 hover:bg-primary/5 transition-colors ${i % 2 === 1 ? 'bg-background/40' : ''}`}
                                            >
                                                <td className="px-2.5 sm:px-4 py-2.5">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                                            <span className="text-primary text-[10px] sm:text-xs font-bold">
                                                                {s.studentName?.charAt(0)?.toUpperCase() || '?'}
                                                            </span>
                                                        </div>
                                                        <span className="text-[11px] sm:text-sm font-semibold text-foreground whitespace-nowrap">{s.studentName}</span>
                                                    </div>
                                                </td>
                                                <td className="px-2.5 sm:px-4 py-2.5 whitespace-nowrap">
                                                    <span className="inline-flex items-center rounded-md bg-primary/10 text-primary px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-semibold">
                                                        {s.className || '—'}
                                                    </span>
                                                </td>
                                                <td className="px-2.5 sm:px-4 py-2.5 text-[11px] sm:text-sm text-muted whitespace-nowrap">{s.sectionName || '—'}</td>
                                                <td className="px-2.5 sm:px-4 py-2.5 text-[11px] sm:text-sm text-muted whitespace-nowrap">{s.fatherName || '—'}</td>
                                                <td className="px-2.5 sm:px-4 py-2.5 text-[11px] sm:text-sm text-muted whitespace-nowrap">{s.motherName || '—'}</td>
                                                <td className="px-2.5 sm:px-4 py-2.5 whitespace-nowrap">
                                                    <div className="flex flex-col gap-0.5">
                                                        {s.mobileNumber && (
                                                            <span className="text-[11px] sm:text-sm text-foreground flex items-center gap-1">
                                                                <i className="fas fa-phone text-[8px] sm:text-[9px] text-primary"></i>
                                                                {s.mobileNumber}
                                                            </span>
                                                        )}
                                                        {s.alternateMobile && (
                                                            <span className="text-[10px] sm:text-xs text-muted flex items-center gap-1">
                                                                <i className="fas fa-phone text-[8px] sm:text-[9px]"></i>
                                                                {s.alternateMobile}
                                                            </span>
                                                        )}
                                                        {!s.mobileNumber && !s.alternateMobile && <span className="text-[11px] sm:text-sm text-muted">—</span>}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            )
            }

        </>
    );
}

// Small UI Helper for Grid Alignment
const InfoField = ({ label, isEdit, children }: { label: string, isEdit: boolean, children: React.ReactNode }) => (
    <div className={`flex flex-col ${isEdit ? 'gap-1' : 'gap-1.5'}`}>
        <label className="text-xs font-semibold text-muted uppercase tracking-wide">{label}</label>
        {children}
    </div>
);