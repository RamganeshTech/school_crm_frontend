


import { useMemo, useState } from "react";
import {
    useGetDetectionConfig,
    useResetDetectionConfig,
    useUpdateDetectionConfig,
    type IMisuseWeights,
    type IThresholds,
} from "../../../api_services/transport_api/trasnportDetectionApi";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import InfoTooltip from "../../../shared/ui/InfoToolTip";

// ---------- Field metadata (drives both display and edit mode) ----------

// type ThresholdField = { key: keyof IThresholds; label: string; unit: string; group: string };
type ThresholdField = { key: keyof IThresholds; label: string; unit: string; group: string; description: string };
const THRESHOLD_FIELDS: ThresholdField[] = [
    { key: "pingIntervalMovingSec", label: "Ping interval while moving", unit: "sec", group: "Pings & movement", description: "How often the app sends a GPS location while the bus is moving." },
    { key: "pingIntervalStationarySec", label: "Ping interval when stationary", unit: "sec", group: "Pings & movement", description: "How often the app sends a GPS location while the bus is standing still." },
    // { key: "haltRadiusM", label: "Halt radius", unit: "m", group: "Pings & movement", description: "How far the bus can drift and still count as 'not moved' for halt detection." },
    // { key: "haltMinDurationMin", label: "Halt minimum duration", unit: "min", group: "Pings & movement", description: "Minimum time the bus must stay still before it's treated as a halt." },

    // { key: "routeStopGeofenceRadiusM", label: "Route stop geofence radius", unit: "m", group: "Route & geofencing", description: "How close the bus must be to a route stop to count as having reached it." },

    { key: "haltRadiusM", label: "Halt radius", unit: "m", group: "Pings & movement", description: "How far the bus can drift and still count as 'not moved' for halt detection." },
    { key: "haltMinDurationMin", label: "Halt minimum duration", unit: "min", group: "Pings & movement", description: "Minimum time the bus must stay still before it's treated as a halt." },
    { key: "gpsGapFlagMin", label: "GPS gap flag threshold", unit: "min", group: "Pings & movement", description: "If no location update comes in for longer than this during a trip, it's flagged as a possible tracking gap." },
    { key: "haltSpeedKmh", label: "Halt speed cutoff", unit: "km/h", group: "Pings & movement", description: "Speed at or below which the bus is treated as stopped, rather than just moving slowly." },

    { key: "routeStopGeofenceRadiusM", label: "Route stop geofence radius", unit: "m", group: "Route & geofencing", description: "How close the bus must be to a route stop to count as having reached it." },
    { key: "routeCorridorWidthM", label: "Route corridor width", unit: "m", group: "Route & geofencing", description: "How far the bus can be from the planned route line and still count as on-route." },
    { key: "adherenceFlagPct", label: "Adherence flag threshold", unit: "%", group: "Route & geofencing", description: "If the trip's on-route percentage falls below this, it gets flagged for review." },

    { key: "breakNudgeFirstMin", label: "First break nudge", unit: "min", group: "Breaks & auto-close", description: "After this many minutes stopped off-route, the driver gets asked if they're on a break." },
    { key: "breakNudgeSecondMin", label: "Second break nudge", unit: "min", group: "Breaks & auto-close", description: "A second reminder is sent to the driver if they still haven't responded by this time." },
    { key: "breakFlagMin", label: "Flag to Principal after", unit: "min", group: "Breaks & auto-close", description: "If the driver still hasn't responded by this time, the Principal is notified." },
    { key: "autoCloseDepotMin", label: "Auto-close at depot after", unit: "min", group: "Breaks & auto-close", description: "If the bus has been parked at the depot this long with the trip still open, it closes automatically." },

    { key: "fuelEfficiencyDeviationPct", label: "Fuel efficiency deviation flag", unit: "%", group: "Efficiency & data quality", description: "Flags a bus if its km/L drops this much below its own baseline average." },
    { key: "odometerGpsGapPct", label: "Odometer vs GPS gap flag", unit: "%", group: "Efficiency & data quality", description: "Flags a trip if the odometer reading and GPS distance disagree by more than this percentage." },

    { key: "minPingsForNoMovementFlag", label: "Min pings before 'no movement' flag", unit: "pings", group: "Efficiency & data quality", description: "A trip is only flagged as 'logged but never actually moved' once at least this many location updates came in with no real distance covered — avoids flagging very short trips by mistake." },


    { key: "maxTripHours", label: "Max trip length before auto-pause", unit: "h", group: "Trip & escalation", description: "A trip open longer than this is automatically paused and flagged — likely forgotten." },
    { key: "escalateUnansweredHours", label: "Escalate unanswered question after", unit: "h", group: "Trip & escalation", description: "An unanswered clarification question is escalated to the Correspondent after this long." },
    { key: "learningPeriodSchoolDays", label: "Learning period per route", unit: "school days", group: "Trip & escalation", description: "Number of school days of data collected before the system starts learning route-specific speed and stop patterns, instead of using these global defaults." },

    // { key: "minRecurrenceForRouteSuggestion", label: "Min recurrence before AI suggestion", unit: "occurrences", group: "Candidate detection", description: "A recurring off-route pattern must repeat this many times before the AI suggests it as a new route or stop." },
    { key: "minRecurrenceForRouteSuggestion", label: "Min recurrence before AI suggestion", unit: "occurrences", group: "Candidate detection", description: "If the same unknown stop or route shows up this many times, the system asks an admin whether to add it." },
    { key: "minUnmatchedCorridorKm", label: "Min unmatched segment length", unit: "km", group: "Candidate detection", description: "If a bus travels off its usual route for at least this distance, it's treated as a possible new route worth adding. Shorter stretches are ignored as minor GPS wobble." },
    { key: "minUnmatchedPointDwellMin", label: "Min dwell time for a stop candidate", unit: "min", group: "Candidate detection", description: "If a bus stops somewhere outside any known place for at least this long, it's treated as a possible new stop worth adding." },
    { key: "unmatchedPointMaxPathM", label: "Max movement for a stop candidate", unit: "m", group: "Candidate detection", description: "If the bus moves more than this total meter distance during an unexplained stretch, it's treated as a possible new route rather than a possible new stop." },

    // { key: "defaultCorridorWidthM", label: "Default corridor candidate width", unit: "m", group: "Candidate detection", description: "Starting corridor width given to a newly suggested route, before anyone adjusts it." },
    // { key: "defaultPointRadiusM", label: "Default point candidate radius", unit: "m", group: "Candidate detection", description: "Starting radius given to a newly suggested stop/place, before anyone adjusts it." },

    { key: "defaultCorridorWidthM", label: "Default corridor candidate width", unit: "m", group: "Candidate detection", description: "Starting corridor width given to a newly suggested route, before anyone adjusts it." },
    { key: "defaultPointRadiusM", label: "Default point candidate radius", unit: "m", group: "Candidate detection", description: "Starting radius given to a newly suggested stop/place, before anyone adjusts it." },
    { key: "candidateMergeRadiusM", label: "New place/route match distance", unit: "m", group: "Candidate detection", description: "If a newly spotted stop or route is within this distance of one already being considered, they're treated as the same one instead of creating a duplicate suggestion." },


    // --- auto start/stop (geofence-based) ---
    { key: "minVehicleSpeedKmh", label: "Minimum speed to auto-start trip", unit: "km/h", group: "Auto start/stop", description: "The driver must be moving at least this fast after leaving school/depot/workshop for the trip to auto-start. Keeps walking or a bike ride (e.g. going for lunch) from accidentally starting a trip." },
    { key: "minTripDurationMin", label: "Minimum trip duration before auto-end", unit: "min", group: "Auto start/stop", description: "An auto-started trip must run at least this long before it can auto-end on arrival. Stops a short phone-call stop near the gate, or GPS jitter at the boundary, from closing the trip too early." },
];

const WEIGHT_FIELDS: { key: keyof IMisuseWeights; label: string }[] = [
    { key: "trackerVsPhoneMismatch", label: "Bus tracker vs phone mismatch" },
    { key: "corridorAdherenceAndStops", label: "Route corridor adherence + stops hit" },
    { key: "motionSignature", label: "Speed / acceleration signature" },
    { key: "deviceSignals", label: "Device signals (registered phone, mock-location, vibration)" },
    { key: "rosterSignals", label: "Roster signals (leave, start place, duty window)" },
];

const GROUP_ICONS: Record<string, string> = {
    "Pings & movement": "fas fa-satellite-dish",
    "Route & geofencing": "fas fa-route",
    "Breaks & auto-close": "fas fa-mug-hot",
    "Efficiency & data quality": "fas fa-gas-pump",
    "Trip & escalation": "fas fa-triangle-exclamation",
    "Candidate detection": "fas fa-wand-magic-sparkles",
    "Auto start/stop": "fas fa-toggle-on",
};

const GROUP_ORDER = ["Pings & movement", "Route & geofencing", "Breaks & auto-close",
    "Efficiency & data quality", "Trip & escalation", "Candidate detection", "Auto start/stop"];

export default function TransportThresholdDetection() {
    const { data: config, isLoading, isError, error } = useGetDetectionConfig();
    const updateMutation = useUpdateDetectionConfig();
    const resetMutation = useResetDetectionConfig();

    const [isEditing, setIsEditing] = useState(false);
    const [confirmingReset, setConfirmingReset] = useState(false);
    const [draftThresholds, setDraftThresholds] = useState<IThresholds | null>(null);
    const [draftWeights, setDraftWeights] = useState<IMisuseWeights | null>(null);

    const groupedFields = useMemo(() => {
        return GROUP_ORDER.map((group) => ({
            group,
            fields: THRESHOLD_FIELDS.filter((f) => f.group === group),
        }));
    }, []);

    const weightSum = useMemo(
        () => (draftWeights ? Object.values(draftWeights).reduce((a, b) => a + b, 0) : 0),
        [draftWeights]
    );
    const weightSumValid = weightSum === 100;

    const startEditing = () => {
        if (!config) return;
        setDraftThresholds({ ...config.thresholds });
        setDraftWeights({ ...config.misuseWeights });
        setIsEditing(true);
    };

    const cancelEditing = () => {
        setDraftThresholds(null);
        setDraftWeights(null);
        setIsEditing(false);
    };

    const handleThresholdChange = (key: keyof IThresholds, value: number) => {
        setDraftThresholds((prev) => (prev ? { ...prev, [key]: value } : prev));
    };

    const handleWeightChange = (key: keyof IMisuseWeights, value: number) => {
        setDraftWeights((prev) => (prev ? { ...prev, [key]: value } : prev));
    };

    const handleSave = () => {
        if (!draftThresholds || !draftWeights || !weightSumValid) return;
        updateMutation.mutate(
            { thresholds: draftThresholds, misuseWeights: draftWeights },
            { onSuccess: () => setIsEditing(false) }
        );
    };

    const handleReset = () => {
        resetMutation.mutate(undefined, {
            onSuccess: () => {
                setConfirmingReset(false);
                cancelEditing();
            },
        });
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20 text-sm text-muted">
                <i className="fas fa-spinner fa-spin mr-2"></i> Loading detection thresholds…
            </div>
        );
    }

    if (isError || !config) {
        return (
            <div className="mx-auto max-w-xl rounded-xl border border-danger/30 bg-danger/10 p-6 text-sm text-danger">
                Couldn&apos;t load detection thresholds{error instanceof Error ? `: ${error.message}` : "."}
            </div>
        );
    }

    return (
        <div className="w-full px-4 pb-10 sm:px-6">
            {/* Header */}
            <header className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-sliders-h text-primary"></i>
                        Detection thresholds
                    </h1>
                    <p className="text-sm text-muted mt-1">
                        Controls how trips get classified and scored for this school · Version {config.version}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {!isEditing ? (
                        <>
                            <Button
                                variant="outline"
                                leftIcon="fas fa-rotate-left"
                                onClick={() => setConfirmingReset(true)}
                                className="w-full sm:w-auto whitespace-nowrap"
                            >
                                Reset to defaults
                            </Button>
                            <Button
                                onClick={startEditing}
                                leftIcon="fas fa-pen"
                                className="w-full sm:w-auto whitespace-nowrap"
                            >
                                Edit
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                variant="outline"
                                onClick={cancelEditing}
                                disabled={updateMutation.isPending}
                                className="w-full sm:w-auto whitespace-nowrap"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSave}
                                isLoading={updateMutation.isPending}
                                disabled={!weightSumValid}
                                leftIcon="fas fa-check"
                                className="w-full sm:w-auto whitespace-nowrap"
                            >
                                Save changes
                            </Button>
                        </>
                    )}
                </div>
            </header>

            {/* Reset confirmation */}
            {confirmingReset && (
                <div className="mb-4 flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-foreground flex items-center gap-2">
                        <i className="fas fa-triangle-exclamation text-warning"></i>
                        This replaces every threshold and weight below with the system defaults. This can&apos;t be undone.
                    </p>
                    <div className="flex shrink-0 gap-2">
                        <Button variant="outline" onClick={() => setConfirmingReset(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleReset} isLoading={resetMutation.isPending}>
                            Yes, reset
                        </Button>
                    </div>
                </div>
            )}

            {/* Threshold groups — compact grid, full width */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
                {groupedFields.map(({ group, fields }) => (
                    <section
                        key={group}
                        className="rounded-xl border border-border bg-surface overflow-hidden"
                    >
                        <div className="flex items-center gap-2 bg-sub-header px-4 py-2.5 border-b border-border">
                            <i className={`${GROUP_ICONS[group]} text-primary text-sm`}></i>
                            <h2 className="text-sm font-semibold text-foreground">{group}</h2>
                        </div>
                        <div className="flex flex-col divide-y divide-border-soft px-4">
                            {fields.map((f) => {
                                const value = isEditing ? draftThresholds?.[f.key] : config.thresholds[f.key];
                                return isEditing ? (
                                    // <div key={f.key} className="py-2.5">
                                    //     <Input
                                    //         // label={f.label}
                                    //         label={`${f.label} (${f.unit})`}
                                    //         type="number"
                                    //         value={value ?? 0}
                                    //         onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                    //             handleThresholdChange(f.key, Number(e.target.value))
                                    //         }
                                    //     />
                                    // </div>

                                    <div key={f.key} className="py-2.5">
                                        <div className="flex items-center gap-1.5 mb-1">
                                            <label className="text-sm font-medium text-foreground">{f.label} ({f.unit})</label>
                                            <InfoTooltip description={f.description} iconSize={14} />
                                        </div>
                                        <Input
                                            type="number"
                                            value={value ?? 0}
                                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                                handleThresholdChange(f.key, Number(e.target.value))
                                            }
                                        />
                                    </div>
                                ) : (
                                    // <div key={f.key} className="flex items-center justify-between gap-3 py-2.5">
                                    //     <span className="text-sm text-muted">{f.label}</span>
                                    //     <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                                    //         {value} <span className="font-normal text-muted">{f.unit}</span>
                                    //     </span>
                                    // </div>

                                    <div key={f.key} className="flex items-center justify-between gap-3 py-2.5">
                                        <span className="text-sm text-muted inline-flex items-center gap-1.5">
                                            {f.label}
                                            <InfoTooltip description={f.description} iconSize={14} />
                                        </span>
                                        <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                                            {value} <span className="font-normal text-muted">{f.unit}</span>
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                ))}

                {/* Misuse score weights */}
                <section className="rounded-xl border border-border bg-surface overflow-hidden lg:col-span-2 xl:col-span-1">
                    <div className="flex items-center justify-between gap-2 bg-sub-header px-4 py-2.5 border-b border-border">
                        <div className="flex items-center gap-2">
                            <i className="fas fa-scale-balanced text-primary text-sm"></i>
                            <h2 className="text-sm font-semibold text-foreground">Misuse score weights</h2>
                        </div>
                        {isEditing && (
                            <span
                                className={`text-xs font-semibold rounded-full px-2 py-0.5 ${weightSumValid ? "text-success bg-success/10" : "text-danger bg-danger/10"
                                    }`}
                            >
                                {weightSum} / 100
                            </span>
                        )}
                    </div>
                    <div className="flex flex-col divide-y divide-border-soft px-4">
                        {WEIGHT_FIELDS.map((f) => {
                            const value = isEditing ? draftWeights?.[f.key] : config.misuseWeights[f.key];
                            return isEditing ? (
                                <div key={f.key} className="py-2.5">
                                    <Input
                                        label={f.label}
                                        type="number"
                                        value={value ?? 0}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                            handleWeightChange(f.key, Number(e.target.value))
                                        }
                                    />
                                </div>
                            ) : (
                                <div key={f.key} className="flex items-center justify-between gap-3 py-2.5">
                                    <span className="text-sm text-muted">{f.label}</span>
                                    <span className="text-sm font-semibold text-foreground">{value}</span>
                                </div>
                            );
                        })}
                    </div>
                    {isEditing && !weightSumValid && (
                        <p className="px-4 pb-3 text-xs text-danger flex items-center gap-1.5">
                            <i className="fas fa-circle-exclamation"></i>
                            Adjust the weights so they total exactly 100 before saving.
                        </p>
                    )}
                    {!isEditing && (
                        <p className="px-4 pb-3 pt-1 text-xs text-muted">Score 0–100 · must total 100</p>
                    )}
                </section>
            </div>
        </div>
    );
}