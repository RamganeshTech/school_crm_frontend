// import { useMemo, useState } from "react";
// import {
//     useGetDetectionConfig,
//     useResetDetectionConfig,
//     useUpdateDetectionConfig,
//     type IMisuseWeights,
//     type IThresholds,
// } from "../../../api_services/transport_api/trasnportDetectionApi";
// import { Button } from "../../../shared/ui/Button";
// import { Input } from "../../../shared/ui/Input";

// // ---------- Field metadata (drives both display and edit mode) ----------

// type ThresholdField = { key: keyof IThresholds; label: string; unit: string; group: string };

// const THRESHOLD_FIELDS: ThresholdField[] = [
//     { key: "pingIntervalMovingSec", label: "Ping interval while moving", unit: "sec", group: "Pings & movement" },
//     { key: "pingIntervalStationarySec", label: "Ping interval when stationary", unit: "sec", group: "Pings & movement" },
//     { key: "haltRadiusM", label: "Halt radius", unit: "m", group: "Pings & movement" },
//     { key: "haltMinDurationMin", label: "Halt minimum duration", unit: "min", group: "Pings & movement" },

//     { key: "routeStopGeofenceRadiusM", label: "Route stop geofence radius", unit: "m", group: "Route & geofencing" },
//     { key: "routeCorridorWidthM", label: "Route corridor width", unit: "m", group: "Route & geofencing" },
//     { key: "adherenceFlagPct", label: "Adherence flag threshold", unit: "%", group: "Route & geofencing" },

//     { key: "breakNudgeFirstMin", label: "First break nudge", unit: "min", group: "Breaks & auto-close" },
//     { key: "breakNudgeSecondMin", label: "Second break nudge", unit: "min", group: "Breaks & auto-close" },
//     { key: "breakFlagMin", label: "Flag to Principal after", unit: "min", group: "Breaks & auto-close" },
//     { key: "autoCloseDepotMin", label: "Auto-close at depot after", unit: "min", group: "Breaks & auto-close" },

//     { key: "fuelEfficiencyDeviationPct", label: "Fuel efficiency deviation flag", unit: "%", group: "Efficiency & data quality" },
//     { key: "odometerGpsGapPct", label: "Odometer vs GPS gap flag", unit: "%", group: "Efficiency & data quality" },

//     { key: "maxTripHours", label: "Max trip length before auto-pause", unit: "h", group: "Trip & escalation" },
//     { key: "escalateUnansweredHours", label: "Escalate unanswered question after", unit: "h", group: "Trip & escalation" },
//     { key: "learningPeriodSchoolDays", label: "Learning period per route", unit: "school days", group: "Trip & escalation" },
// ];

// const WEIGHT_FIELDS: { key: keyof IMisuseWeights; label: string }[] = [
//     { key: "trackerVsPhoneMismatch", label: "Bus tracker vs phone mismatch" },
//     { key: "corridorAdherenceAndStops", label: "Route corridor adherence + stops hit" },
//     { key: "motionSignature", label: "Speed / acceleration signature" },
//     { key: "deviceSignals", label: "Device signals (registered phone, mock-location, vibration)" },
//     { key: "rosterSignals", label: "Roster signals (leave, start place, duty window)" },
// ];

// const GROUP_ORDER = ["Pings & movement", "Route & geofencing", "Breaks & auto-close", "Efficiency & data quality", "Trip & escalation"];

// export default function TransportDetection() {
//     const { data: config, isLoading, isError, error } = useGetDetectionConfig();
//     const updateMutation = useUpdateDetectionConfig();
//     const resetMutation = useResetDetectionConfig();

//     const [isEditing, setIsEditing] = useState(false);
//     const [confirmingReset, setConfirmingReset] = useState(false);
//     const [draftThresholds, setDraftThresholds] = useState<IThresholds | null>(null);
//     const [draftWeights, setDraftWeights] = useState<IMisuseWeights | null>(null);

//     const groupedFields = useMemo(() => {
//         return GROUP_ORDER.map((group) => ({
//             group,
//             fields: THRESHOLD_FIELDS.filter((f) => f.group === group),
//         }));
//     }, []);

//     const weightSum = useMemo(
//         () => (draftWeights ? Object.values(draftWeights).reduce((a, b) => a + b, 0) : 0),
//         [draftWeights]
//     );
//     const weightSumValid = weightSum === 100;

//     const startEditing = () => {
//         if (!config) return;
//         setDraftThresholds({ ...config.thresholds });
//         setDraftWeights({ ...config.misuseWeights });
//         setIsEditing(true);
//     };

//     const cancelEditing = () => {
//         setDraftThresholds(null);
//         setDraftWeights(null);
//         setIsEditing(false);
//     };

//     const handleThresholdChange = (key: keyof IThresholds, value: number) => {
//         setDraftThresholds((prev) => (prev ? { ...prev, [key]: value } : prev));
//     };

//     const handleWeightChange = (key: keyof IMisuseWeights, value: number) => {
//         setDraftWeights((prev) => (prev ? { ...prev, [key]: value } : prev));
//     };

//     const handleSave = () => {
//         if (!draftThresholds || !draftWeights || !weightSumValid) return;
//         updateMutation.mutate(
//             { thresholds: draftThresholds, misuseWeights: draftWeights },
//             { onSuccess: () => setIsEditing(false) }
//         );
//     };

//     const handleReset = () => {
//         resetMutation.mutate(undefined, {
//             onSuccess: () => {
//                 setConfirmingReset(false);
//                 cancelEditing();
//             },
//         });
//     };

//     if (isLoading) {
//         return (
//             <div className="flex items-center justify-center py-20 text-sm text-muted">
//                 Loading detection thresholds…
//             </div>
//         );
//     }

//     if (isError || !config) {
//         return (
//             <div className="mx-auto max-w-xl rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm text-danger">
//                 Couldn&apos;t load detection thresholds{error instanceof Error ? `: ${error.message}` : "."}
//             </div>
//         );
//     }

//     return (
//         <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
//             {/* Header */}
//             <div className="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
//                 <div>
//                     <h1 className="text-xl font-bold text-foreground sm:text-2xl">Detection thresholds</h1>
//                     <p className="mt-1 text-sm text-muted">
//                         Controls how trips get classified and scored for this school. Version {config.version}.
//                     </p>
//                 </div>

//                 <div className="flex flex-wrap items-center gap-2">
//                     {!isEditing ? (
//                         <>
//                             <Button variant="outline" onClick={() => setConfirmingReset(true)}>
//                                 Reset to defaults
//                             </Button>
//                             <Button onClick={startEditing}>Edit</Button>
//                         </>
//                     ) : (
//                         <>
//                             <Button variant="outline" onClick={cancelEditing} disabled={updateMutation.isPending}>
//                                 Cancel
//                             </Button>
//                             <Button
//                                 onClick={handleSave}
//                                 isLoading={updateMutation.isPending}
//                                 disabled={!weightSumValid}
//                             >
//                                 Save changes
//                             </Button>
//                         </>
//                     )}
//                 </div>
//             </div>

//             {/* Reset confirmation */}
//             {confirmingReset && (
//                 <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between">
//                     <p className="text-sm text-foreground">
//                         This replaces every threshold and weight below with the system defaults. This can&apos;t be undone.
//                     </p>
//                     <div className="flex shrink-0 gap-2">
//                         <Button variant="outline" onClick={() => setConfirmingReset(false)}>
//                             Cancel
//                         </Button>
//                         <Button onClick={handleReset} isLoading={resetMutation.isPending}>
//                             Yes, reset
//                         </Button>
//                     </div>
//                 </div>
//             )}

//             {/* Threshold groups */}
//             <div className="flex flex-col gap-5">
//                 {groupedFields.map(({ group, fields }) => (
//                     <section key={group} className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
//                         <h2 className="mb-4 text-base font-semibold text-foreground">{group}</h2>
//                         <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
//                             {fields.map((f) => {
//                                 const value = isEditing ? draftThresholds?.[f.key] : config.thresholds[f.key];
//                                 return isEditing ? (
//                                     <Input
//                                         key={f.key}
//                                         label={f.label}
//                                         type="number"
//                                         value={value ?? 0}
//                                         // onChange={(v: number) => handleThresholdChange(f.key, Number(v))}
//                                         onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleThresholdChange(f.key, Number(e.target.value))}
//                                     />
//                                 ) : (
//                                     <div key={f.key} className="flex flex-col gap-1">
//                                         <span className="text-xs font-medium text-muted">{f.label}</span>
//                                         <span className="text-sm font-semibold text-foreground">
//                                             {value} <span className="font-normal text-muted">{f.unit}</span>
//                                         </span>
//                                     </div>
//                                 );
//                             })}
//                         </div>
//                     </section>
//                 ))}

//                 {/* Misuse score weights */}
//                 <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
//                     <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
//                         <h2 className="text-base font-semibold text-foreground">Misuse score weights</h2>
//                         {isEditing && (
//                             <span className={`text-sm font-semibold ${weightSumValid ? "text-success" : "text-danger"}`}>
//                                 Total: {weightSum} / 100
//                             </span>
//                         )}
//                     </div>
//                     <p className="mb-4 text-sm text-muted">
//                         Score 0–100. These five must always add up to 100.
//                     </p>
//                     <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
//                         {WEIGHT_FIELDS.map((f) => {
//                             const value = isEditing ? draftWeights?.[f.key] : config.misuseWeights[f.key];
//                             return isEditing ? (
//                                 <Input
//                                     key={f.key}
//                                     label={f.label}
//                                     type="number"
//                                     value={value ?? 0}
//                                     // onChange={(v: number) => handleWeightChange(f.key, Number(v))}
//                                     onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleWeightChange(f.key, Number(e.target.value))}
//                                 />
//                             ) : (
//                                 <div key={f.key} className="flex items-center justify-between gap-3 border-b border-border-soft pb-2">
//                                     <span className="text-sm text-muted">{f.label}</span>
//                                     <span className="text-sm font-semibold text-foreground">{value}</span>
//                                 </div>
//                             );
//                         })}
//                     </div>
//                     {isEditing && !weightSumValid && (
//                         <p className="mt-3 text-sm text-danger">
//                             Adjust the weights so they total exactly 100 before saving.
//                         </p>
//                     )}
//                 </section>
//             </div>
//         </div>
//     );
// }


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

// ---------- Field metadata (drives both display and edit mode) ----------

type ThresholdField = { key: keyof IThresholds; label: string; unit: string; group: string };

const THRESHOLD_FIELDS: ThresholdField[] = [
    { key: "pingIntervalMovingSec", label: "Ping interval while moving", unit: "sec", group: "Pings & movement" },
    { key: "pingIntervalStationarySec", label: "Ping interval when stationary", unit: "sec", group: "Pings & movement" },
    { key: "haltRadiusM", label: "Halt radius", unit: "m", group: "Pings & movement" },
    { key: "haltMinDurationMin", label: "Halt minimum duration", unit: "min", group: "Pings & movement" },

    { key: "routeStopGeofenceRadiusM", label: "Route stop geofence radius", unit: "m", group: "Route & geofencing" },
    { key: "routeCorridorWidthM", label: "Route corridor width", unit: "m", group: "Route & geofencing" },
    { key: "adherenceFlagPct", label: "Adherence flag threshold", unit: "%", group: "Route & geofencing" },

    { key: "breakNudgeFirstMin", label: "First break nudge", unit: "min", group: "Breaks & auto-close" },
    { key: "breakNudgeSecondMin", label: "Second break nudge", unit: "min", group: "Breaks & auto-close" },
    { key: "breakFlagMin", label: "Flag to Principal after", unit: "min", group: "Breaks & auto-close" },
    { key: "autoCloseDepotMin", label: "Auto-close at depot after", unit: "min", group: "Breaks & auto-close" },

    { key: "fuelEfficiencyDeviationPct", label: "Fuel efficiency deviation flag", unit: "%", group: "Efficiency & data quality" },
    { key: "odometerGpsGapPct", label: "Odometer vs GPS gap flag", unit: "%", group: "Efficiency & data quality" },

    { key: "maxTripHours", label: "Max trip length before auto-pause", unit: "h", group: "Trip & escalation" },
    { key: "escalateUnansweredHours", label: "Escalate unanswered question after", unit: "h", group: "Trip & escalation" },
    { key: "learningPeriodSchoolDays", label: "Learning period per route", unit: "school days", group: "Trip & escalation" },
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
};

const GROUP_ORDER = ["Pings & movement", "Route & geofencing", "Breaks & auto-close", "Efficiency & data quality", "Trip & escalation"];

export default function TransportDetection() {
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
                                    <div key={f.key} className="py-2.5">
                                        <Input
                                            label={f.label}
                                            type="number"
                                            value={value ?? 0}
                                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                                handleThresholdChange(f.key, Number(e.target.value))
                                            }
                                        />
                                    </div>
                                ) : (
                                    <div key={f.key} className="flex items-center justify-between gap-3 py-2.5">
                                        <span className="text-sm text-muted">{f.label}</span>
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
                                className={`text-xs font-semibold rounded-full px-2 py-0.5 ${
                                    weightSumValid ? "text-success bg-success/10" : "text-danger bg-danger/10"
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