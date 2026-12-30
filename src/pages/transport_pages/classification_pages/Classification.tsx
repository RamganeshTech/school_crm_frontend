// Classification.tsx
import React, { useMemo, useState } from 'react';
import { toast } from '../../../shared/ui/ToastContext';
import { Card, CardContent } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { useAuthData } from '../../../hooks/useAuthData';
import { useAnswerClassification, useDeleteClassification, useGetAllClassifications } from '../../../api_services/transport_api/classificationApi';
import { useNavigate } from 'react-router-dom';

/* ------------------------------------------------------------------ */
/* Types — mirror the backend ClassificationModel, adapted for the    */
/* frontend (ids/dates as strings, refs populated where the API does) */
/* ------------------------------------------------------------------ */

type ClassificationSeverity = 'low' | 'medium' | 'high';
type ClassificationStatus = 'open' | 'resolved' | 'escalated' | 'voided';
export type UserRole = 'administrator' | 'viceprincipal' | 'principal' | 'correspondent';

interface IEvidenceSignal {
    label: string;
    weight: number;
    score: number;
    detail: string;
}

interface IQuestionOption {
    _id: string;
    text: string;
}

interface ISelectedOption {
    _id: string;
    text: string;
}

interface IPerTripAnswer {
    tripId: string;
    assignedDriverId: string;
}

interface IClassificationAnswer {
    selectedOption?: ISelectedOption;
    selectedType?: ISelectedOption;
    note?: string;
    answeredBy?: { _id: string; name: string } | string;
    answeredByRole?: UserRole;
    answeredAt?: string;
    perTrip?: IPerTripAnswer[];
    rememberAsRule?: boolean;
}

export interface IClassificationQuestion {
    _id: string;
    category?: string;
    severity?: ClassificationSeverity;
    routedRole?: UserRole[];
    refModel?: string;
    refId?: string;
    title: string;
    evidence?: IEvidenceSignal[];
    options?: IQuestionOption[];
    type?: IQuestionOption[];

    perTripBreakdown?: boolean;
    misuseScore?: number;
    status?: ClassificationStatus;
    answer?: IClassificationAnswer;
    ruleId?: { _id: string; description: string } | string | null;
    generatedBy?: 'system' | 'ai';
    createdAt: string;
    updatedAt: string;
}

export interface IAnswerClassificationPayload {
    classificationId: string;
    selectedOptionId: string;
    selectedTypeId?: string;
    note?: string;
    rememberAsRule: boolean;
    perTrip?: IPerTripAnswer[];
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                     */
/* ------------------------------------------------------------------ */

type FilterTab = 'open' | 'resolved' | 'all';

const ROLE_LABELS: Record<UserRole, string> = {
    administrator: 'Administrator',
    viceprincipal: 'Vice Principal',
    principal: 'Principal',
    correspondent: 'Correspondent',
};

const SEVERITY_STYLES: Record<ClassificationSeverity, { border: string; pill: string; label: string }> = {
    high: { border: 'border-l-danger', pill: 'bg-danger/10 text-danger', label: 'High' },
    medium: { border: 'border-l-warning', pill: 'bg-warning/10 text-warning', label: 'Medium' },
    low: { border: 'border-l-primary', pill: 'bg-primary-soft text-primary', label: 'Low' },
};

const STATUS_STYLES: Record<ClassificationStatus, { pill: string; label: string }> = {
    open: { pill: 'bg-warning/10 text-warning', label: 'Open' },
    escalated: { pill: 'bg-danger/10 text-danger', label: 'Escalated' },
    resolved: { pill: 'bg-success/10 text-success', label: 'Resolved' },
    voided: { pill: 'bg-sub-header text-muted', label: 'Voided' },
};

function formatCategory(category?: string): string {
    if (!category) return 'General';
    const spaced = category.replace(/_/g, ' ');
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function formatDateTime(value?: string): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function answeredByName(answer?: IClassificationAnswer): string {
    if (!answer?.answeredBy) return '—';
    if (typeof answer.answeredBy === 'string') return answer.answeredBy;
    return answer.answeredBy.name;
}

/* ------------------------------------------------------------------ */
/* Per-trip assignment rows (only rendered when perTripBreakdown)      */
/* ------------------------------------------------------------------ */

interface PerTripEditorProps {
    rows: IPerTripAnswer[];
    onChange: (rows: IPerTripAnswer[]) => void;
}

const PerTripEditor: React.FC<PerTripEditorProps> = ({ rows, onChange }) => {
    const updateRow = (idx: number, key: keyof IPerTripAnswer, value: string) => {
        const next = rows.map((r, i) => (i === idx ? { ...r, [key]: value } : r));
        onChange(next);
    };

    const removeRow = (idx: number) => onChange(rows.filter((_, i) => i !== idx));
    const addRow = () => onChange([...rows, { tripId: '', assignedDriverId: '' }]);

    return (
        <div className="mt-3 rounded-lg border border-border-soft bg-background p-3">
            <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-foreground">Per-trip driver assignment</p>
                <button
                    type="button"
                    onClick={addRow}
                    className="cursor-pointer text-xs font-medium text-primary hover:text-primary-hover"
                >
                    <i className="fas fa-plus mr-1" />
                    Add trip
                </button>
            </div>

            {rows.length === 0 ? (
                <p className="mt-2 text-xs text-muted">No trips added yet. Add at least one to resolve this question.</p>
            ) : (
                <div className="mt-2 flex flex-col gap-2">
                    {rows.map((row, idx) => (
                        <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                                value={row.tripId}
                                onChange={e => updateRow(idx, 'tripId', e.target.value)}
                                placeholder="Trip ID"
                                className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary sm:w-1/2"
                            />
                            <input
                                value={row.assignedDriverId}
                                onChange={e => updateRow(idx, 'assignedDriverId', e.target.value)}
                                placeholder="Driver ID"
                                className="w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary sm:w-1/2"
                            />
                            <button
                                type="button"
                                onClick={() => removeRow(idx)}
                                className="cursor-pointer self-start text-danger hover:text-danger/80 sm:self-center"
                                aria-label="Remove row"
                            >
                                <i className="fas fa-trash-alt text-xs" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* One clarification card                                              */
/* ------------------------------------------------------------------ */

interface ClassificationCardProps {
    question: IClassificationQuestion;
    currentRole: UserRole;
    onAnswer: (payload: IAnswerClassificationPayload) => void;
    onDelete: (id: string) => void;
    isAnswering: boolean;
    isDeleting: boolean;
}

const ClassificationCard: React.FC<ClassificationCardProps> = ({
    question,
    currentRole,
    onAnswer,
    onDelete,
    isAnswering,
    isDeleting,
}) => {
    const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
    const navigate = useNavigate(); // react-router-dom
    const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
    const [note, setNote] = useState('');
    const [remember, setRemember] = useState(false);
    const [perTripRows, setPerTripRows] = useState<IPerTripAnswer[]>([]);
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    const severity = question.severity ?? 'low';
    const status = question.status ?? 'open';
    const severityStyle = SEVERITY_STYLES[severity];
    const statusStyle = STATUS_STYLES[status];

    const canAct = currentRole === 'correspondent' || (question.routedRole ?? []).includes(currentRole);
    const canDelete = currentRole === 'correspondent' || currentRole === 'administrator';
    // const isActionable = (status === 'open' || status === 'escalated') && canAct;

    const ruleDescription =
        question.ruleId && typeof question.ruleId !== 'string' ? question.ruleId.description : null;

    const handleSubmit = () => {
        if (!selectedOptionId) {
            toast.error('Select an option before submitting');
            return;
        }

        const needsType = (question.type?.length ?? 0) > 0;

        if (needsType && !selectedTypeId) {
            toast.error('Select what this place/route is before submitting');
            return;
        }

        if (question.perTripBreakdown) {
            if (perTripRows.length === 0 || perTripRows.some(r => !r.tripId.trim() || !r.assignedDriverId.trim())) {
                toast.error('Fill in a trip ID and driver for every row');
                return;
            }
        }
        onAnswer({
            classificationId: question._id,
            selectedOptionId,
            selectedTypeId: needsType ? selectedTypeId! : undefined,
            note: note.trim() || undefined,
            rememberAsRule: remember,
            perTrip: question.perTripBreakdown ? perTripRows : undefined,
        });
    };

    const handleDeleteClick = () => {
        if (!confirmingDelete) {
            setConfirmingDelete(true);
            return;
        }
        onDelete(question._id);
    };

    return (
        <Card className={`border-l-4 ${severityStyle.border}`}>
            <CardContent className="p-4 sm:p-5">
                {/* top meta row */}
                {/* <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${severityStyle.pill}`}>
                        {severityStyle.label}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyle.pill}`}>
                        {statusStyle.label}
                    </span>
                    <span className="rounded-full bg-sub-header px-2 py-0.5 text-[11px] font-medium text-muted">
                        {formatCategory(question.category)}
                    </span>
                    {typeof question.misuseScore === 'number' && (
                        <span className="rounded-full bg-sub-header px-2 py-0.5 text-[11px] font-medium text-muted">
                            Score {question.misuseScore}
                        </span>
                    )}
                    {question.generatedBy === 'ai' && (
                        <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                            <i className="fas fa-wand-magic-sparkles mr-1" />
                            AI drafted
                        </span>
                    )}
                </div> */}

                {/* top meta row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <div className="flex flex-wrap items-center gap-2">
                        {/* <span className="font-mono text-[11px] text-foreground/70">{question._id}</span> */}
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${severityStyle.pill}`}>
                            {severityStyle.label}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyle.pill}`}>
                            {statusStyle.label}
                        </span>
                        <span className="rounded-full bg-sub-header px-2 py-0.5 text-[11px] font-medium text-muted">
                            {formatCategory(question.category)}
                        </span>
                        {typeof question.misuseScore === 'number' && (
                            <span className="rounded-full bg-sub-header px-2 py-0.5 text-[11px] font-medium text-muted">
                                Score {question.misuseScore}
                            </span>
                        )}
                        {question.generatedBy === 'ai' && (
                            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                                <i className="fas fa-wand-magic-sparkles mr-1" />
                                AI drafted
                            </span>
                        )}
                    </div>

                    {question.refModel === 'GeofenceCandidateModel' && question.refId && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            leftIcon="fas fa-map-location-dot"
                            className="ml-auto shrink-0"
                            onClick={() => navigate(`/transport/geofence-candidates?id=${question.refId}`)}
                        >
                            Review unlisted stop / route
                        </Button>
                    )}
                </div>

                {/* routed roles */}
                {question.routedRole && question.routedRole.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        <span className='font-semibold'>Routed to:</span>
                        {question.routedRole.map(r => (
                            <span
                                key={r}
                                className="rounded-full border border-border-soft bg-surface px-2 py-0.5 text-[11px] font-medium text-foreground"
                            >
                                {ROLE_LABELS[r]}
                            </span>
                        ))}
                    </div>
                )}

                {/* title */}
                <h3 className="mt-2.5 text-sm font-semibold leading-snug text-foreground sm:text-[15px]">
                    {question.title}
                </h3>

                {/* evidence */}
                {question.evidence && question.evidence.length > 0 && (
                    <div className="mt-3 rounded-lg bg-sub-header p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Evidence</p>
                        <ul className="mt-1.5 flex flex-col gap-1">
                            {question.evidence.map((e, i) => (
                                <li key={i} className="text-xs text-foreground/80">
                                    <span className="font-medium text-foreground">{e.label}</span>
                                    {typeof e.weight === 'number' && (
                                        <span className="ml-1 text-muted">
                                            ({e.score}/{e.weight})
                                        </span>
                                    )}
                                    {e.detail && <span className="block text-muted">{e.detail}</span>}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* geofence candidate shortcut — only for this refModel */}
                {/* {question.refModel === 'GeofenceCandidateModel' && question.refId && (
                    <div className="mt-3 flex justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            leftIcon="fas fa-map-location-dot"
                            onClick={() =>
                                navigate(`../geofence-candidate?id=${question.refId}`)
                            }
                        >
                            Review unlisted stop / route
                        </Button>
                    </div>
                )} */}


                {/* ---------------- resolved view ---------------- */}
                {status === 'resolved' || status === 'voided' ? (
                    <div className="mt-3 rounded-lg border border-success/30 bg-success/5 p-3">
                        {/* <p className="text-sm font-semibold text-success">
                            <i className="fas fa-check-circle mr-1.5" />
                            {question.answer?.selectedOption?.text ?? 'Resolved'}
                        </p> */}
                        <p className="text-sm font-semibold text-success">
                            <i className="fas fa-check-circle mr-1.5" />
                            {question.answer?.selectedOption?.text ?? 'Resolved'}
                            {question.answer?.selectedType?.text ? ` · ${question.answer?.selectedType?.text}` : ''}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                            {answeredByName(question.answer)}
                            {question.answer?.answeredByRole ? ` · ${ROLE_LABELS[question.answer.answeredByRole]}` : ''}
                            {' · '}
                            {formatDateTime(question.answer?.answeredAt)}
                        </p>
                        {question.answer?.note && (
                            <p className="mt-1.5 text-xs text-foreground/80">Note: {question.answer.note}</p>
                        )}
                        {ruleDescription && (
                            <p className="mt-1.5 text-xs text-primary">
                                <i className="fas fa-brain mr-1" />
                                Learned as a rule: {ruleDescription}
                            </p>
                        )}
                    </div>
                ) : (
                    /* ---------------- open / escalated view ---------------- */
                    <div className="mt-3">
                        {!canAct ? (
                            <p className="text-xs italic text-muted">This question is not routed to your role.</p>
                        ) : (
                            <>
                                <div className="flex flex-wrap gap-2">
                                    {(question.options ?? []).map(opt => {
                                        const isSelected = selectedOptionId === opt._id;
                                        return (
                                            <button
                                                key={opt._id}
                                                type="button"
                                                // onClick={() => setSelectedOptionId(opt._id)}
                                                onClick={() => { setSelectedOptionId(opt._id); setSelectedTypeId(null); }}

                                                disabled={isAnswering}
                                                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isSelected
                                                    ? 'border-primary bg-primary text-inverse'
                                                    : 'border-border bg-surface text-foreground hover:border-primary hover:text-primary'
                                                    }`}
                                            >
                                                {opt.text}
                                            </button>
                                        );
                                    })}
                                </div>


                                {(question.type?.length ?? 0) > 0 && (
                                    <div className="mt-3">
                                        <p className="text-sm font-semibold  tracking-wide text-muted">
                                            What type is this?
                                        </p>
                                        <div className="mt-1.5 flex flex-wrap gap-2">
                                            {(question.type ?? []).map(t => {
                                                const isSelected = selectedTypeId === t._id;
                                                return (
                                                    <button
                                                        key={t._id}
                                                        type="button"
                                                        onClick={() => setSelectedTypeId(t._id)}
                                                        disabled={isAnswering}
                                                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${isSelected
                                                            ? 'border-primary bg-primary text-inverse'
                                                            : 'border-border bg-surface text-foreground hover:border-primary hover:text-primary'
                                                            }`}
                                                    >
                                                        {t.text}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {question.perTripBreakdown && (
                                    <PerTripEditor rows={perTripRows} onChange={setPerTripRows} />
                                )}

                                <textarea
                                    value={note}
                                    onChange={e => setNote(e.target.value)}
                                    placeholder="Add a note (optional)"
                                    rows={2}
                                    className="mt-3 w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
                                />

                                <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
                                        <input
                                            type="checkbox"
                                            checked={remember}
                                            onChange={e => setRemember(e.target.checked)}
                                            className="h-3.5 w-3.5 cursor-pointer accent-primary"
                                        />
                                        Remember this: auto-classify similar cases in future
                                    </label>

                                    <Button
                                        onClick={handleSubmit}
                                        isLoading={isAnswering}
                                        // disabled={!selectedOptionId}
                                        disabled={!selectedOptionId || (!!question.type?.length && !selectedTypeId)}
                                        leftIcon="fas fa-check"
                                        className="w-full cursor-pointer sm:w-auto"
                                    >
                                        Submit answer
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* footer: created date + delete */}
                <div className="mt-4 flex items-center justify-between border-t border-border-soft pt-3">
                    <span className="text-[11px] text-muted">Raised {formatDateTime(question.createdAt)}</span>
                    {canDelete && (
                        <button
                            type="button"
                            onClick={handleDeleteClick}
                            disabled={isDeleting}
                            onBlur={() => setConfirmingDelete(false)}
                            className={`cursor-pointer text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${confirmingDelete ? 'text-danger' : 'text-muted hover:text-danger'
                                }`}
                        >
                            <i className="fas fa-trash-alt mr-1" />
                            {confirmingDelete ? 'Click again to confirm' : 'Delete'}
                        </button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};

/* ------------------------------------------------------------------ */
/* Main page                                                            */
/* ------------------------------------------------------------------ */

const FILTER_TABS: { key: FilterTab; label: string }[] = [
    { key: 'open', label: 'Open' },
    { key: 'resolved', label: 'Resolved' },
    { key: 'all', label: 'All' },
];


/* ------------------------------------------------------------------ */
/* TEMP: dummy preview data — remove once real classifications exist   */
/* ------------------------------------------------------------------ */

// const USE_DUMMY_DATA = true;

// const DUMMY_CLASSIFICATIONS: IClassificationQuestion[] = [
//     {
//         _id: 'dummy-q-1041',
//         category: 'bus_phone_mismatch',
//         severity: 'high',
//         routedRole: ['correspondent', 'administrator', 'viceprincipal', 'principal'],
//         refModel: 'DailyTripLogModel',
//         refId: 'trip-0419',
//         title:
//             "Driver Karthik V is marked On leave, but his phone started a trip for Bus No 1001 at 10:12. The bus tracker never left the depot. The trail looks like a two-wheeler. Was this an authorised trip?",
//         evidence: [
//             { label: 'Bus tracker vs phone mismatch', weight: 40, score: 40, detail: 'Hardware tracker: ignition OFF, stationary at depot 00:00–23:59' },
//             { label: 'Route corridor adherence + stops hit', weight: 30, score: 30, detail: 'Phone trail: ~10 km of loops, 0/4 route stops, adherence 0%' },
//             { label: 'Speed / acceleration signature', weight: 15, score: 14, detail: 'Acceleration bursts 3.1 m/s² (bus profile ≤ 1.5 m/s²)' },
//         ],
//         options: [
//             { _id: 'opt-1', text: 'Not authorised – mark as misuse' },
//             { _id: 'opt-2', text: 'Authorised errand – reclassify as admin duty' },
//             { _id: 'opt-3', text: 'Device/test error – void trip' },
//         ],
//         perTripBreakdown: false,
//         misuseScore: 92,
//         status: 'open',
//         generatedBy: 'ai',
//         createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
//         updatedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
//     },
//     {
//         _id: 'dummy-q-1042',
//         category: 'duplicate_trip',
//         severity: 'medium',
//         routedRole: ['administrator', 'viceprincipal'],
//         refModel: 'DailyTripLogModel',
//         refId: 'trip-0388',
//         title:
//             'TN-BQ-2027 shows two trip logs today for the Velachery → Thiruvanmiyur route, three hours apart. Were these two genuine trips or a duplicate entry?',
//         evidence: [
//             { label: 'Trip window A', weight: 0, score: 0, detail: 'Trip 0388: 06:58–08:31, 18.4 GPS km' },
//             { label: 'Trip window B', weight: 0, score: 0, detail: 'Trip 0402: 10:02–11:20, 17.9 GPS km, students boarded 0' },
//         ],
//         options: [
//             { _id: 'opt-1', text: 'Two genuine trips' },
//             { _id: 'opt-2', text: 'Duplicate – merge into one' },
//             { _id: 'opt-3', text: 'Second was a dead-run / service' },
//         ],
//         perTripBreakdown: false,
//         misuseScore: 46,
//         status: 'open',
//         generatedBy: 'system',
//         createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
//         updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
//     },
//     {
//         _id: 'dummy-q-1045',
//         category: 'driver_attribution',
//         severity: 'high',
//         routedRole: ['administrator', 'viceprincipal'],
//         refModel: 'DailyTripLogModel',
//         refId: 'bus-001-05dec',
//         title:
//             'Ramesh K is on leave today, but Bus TN-BQ-2025 (his usual bus) shows three completed trips. Please confirm which driver actually drove each trip.',
//         evidence: [
//             { label: 'Trip 0405', weight: 0, score: 0, detail: '06:50 – started from Anbu T phone' },
//             { label: 'Trip 0412', weight: 0, score: 0, detail: '07:05 – started from Anbu T phone' },
//             { label: 'Trip 0430', weight: 0, score: 0, detail: '14:35 – started from Ramesh K phone (on leave!)' },
//         ],
//         options: [
//             { _id: 'opt-1', text: 'Anbu T drove all three' },
//             { _id: 'opt-2', text: 'Ramesh K came in for the afternoon' },
//             { _id: 'opt-3', text: 'Let me assign per trip' },
//         ],
//         perTripBreakdown: true,
//         misuseScore: 58,
//         status: 'open',
//         generatedBy: 'system',
//         createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
//         updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
//     },
//     {
//         _id: 'dummy-q-1046',
//         category: 'fuel_mismatch',
//         severity: 'low',
//         routedRole: ['administrator'],
//         refModel: 'FuelLogModel',
//         refId: 'fuel-221',
//         title:
//             'TN-BQ-2028 has a fuel log of 45 L at 16:05 yesterday, but GPS shows no pump visit between 15:30 and 16:40. Was the fuel filled from a can at the depot, or is the entry wrong?',
//         evidence: [
//             { label: 'Fuel log', weight: 0, score: 0, detail: 'Fuel log: 45 L @ ₹94.2 = ₹4,239, Indian Oil' },
//             { label: 'GPS', weight: 0, score: 0, detail: 'GPS: bus at depot geofence 15:22–17:10' },
//         ],
//         options: [
//             { _id: 'opt-1', text: 'Filled from can / barrel' },
//             { _id: 'opt-2', text: 'Entry date wrong – pick correct date' },
//             { _id: 'opt-3', text: 'Investigate' },
//         ],
//         perTripBreakdown: false,
//         misuseScore: 18,
//         status: 'open',
//         generatedBy: 'ai',
//         createdAt: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
//         updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
//     },
//     {
//         _id: 'dummy-q-1039',
//         category: 'odometer_gap',
//         severity: 'medium',
//         routedRole: ['administrator', 'viceprincipal'],
//         refModel: 'DailyTripLogModel',
//         refId: 'trip-0350',
//         title: 'Odometer entered at fuel fill (13,940) differs from GPS by 14%. Was the odometer misread or was the tracker off for part of the day?',
//         evidence: [
//             { label: 'Odometer delta', weight: 0, score: 0, detail: 'Odometer delta 214 km' },
//             { label: 'GPS delta', weight: 0, score: 0, detail: 'GPS delta 188 km' },
//             { label: 'GPS gap', weight: 0, score: 0, detail: 'GPS gap 12:10–13:05 (55 min, phone battery 3%)' },
//         ],
//         options: [
//             { _id: 'opt-1', text: 'Odometer misread' },
//             { _id: 'opt-2', text: 'Tracker was off – accept odometer' },
//         ],
//         perTripBreakdown: false,
//         misuseScore: 34,
//         status: 'resolved',
//         answer: {
//             selectedOption: { _id: 'opt-2', text: 'Tracker was off – accept odometer' },
//             note: 'Battery died mid-trip, confirmed with driver.',
//             answeredBy: { _id: 'u-1', name: 'Meenakshi Mam' },
//             answeredByRole: 'administrator',
//             answeredAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
//             rememberAsRule: true,
//         },
//         ruleId: { _id: 'rule-1', description: 'Phone battery < 5% during a GPS gap → accept odometer km' },
//         generatedBy: 'system',
//         createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
//         updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
//     },

//     {
//         _id: "dummy-q-1040",
//         category: "unmatched_point",
//         severity: "medium",
//         routedRole: ["administrator"],
//         refModel: "GeofenceCandidateModel",
//         refId: "65f1a2b3c4d5e6f7a8b9c0d2",
//         title: "Bus TN-BQ-2028 (ID: 65f1...), driven by Senthil R, travelled an unrecognised stop 3 time(s), most recently on 05 Dec 2026, 18:42 (Trip 65f1...). What is this place?",
//         evidence: [
//             { label: "Occurrences", weight: 0, score: 0, detail: "3 trips stopped here, not matching any known place" },
//             { label: "Dwell time", weight: 0, score: 0, detail: "Most recent stop: 22 min" }
//         ],
//         options: [
//             { _id: "optA1", text: "Yes, add as a new place" },
//             { _id: "optA2", text: "No, ignore" },
//             { _id: "optA3", text: "Wait for more trips" }
//         ],
//         type: [
//             { _id: "typA1", text: "School" },
//             { _id: "typA2", text: "Depot" },
//             { _id: "typA3", text: "Workshop" },
//             { _id: "typA4", text: "Fuel pump" },
//             { _id: "typA5", text: "Route stop" },
//             { _id: "typA6", text: "Home" },
//             { _id: "typA7", text: "Approved halt (meal)" }
//         ],
//         perTripBreakdown: false,
//         misuseScore: 0,
//         status: "open",
//         generatedBy: "ai",
//         createdAt: "2026-12-05T18:45:00.000Z",
//         updatedAt: "2026-12-05T18:45:00.000Z"
//     }
// ];

const Classification: React.FC = () => {
    const { currentRole } = useAuthData();
    const [filter, setFilter] = useState<FilterTab>('open');

    const { data, isLoading, isError, refetch } = useGetAllClassifications({
        status: filter === 'all' ? undefined : filter,
    });

    const answerMutation = useAnswerClassification();
    const deleteMutation = useDeleteClassification();

    const questions: IClassificationQuestion[] = useMemo(() => data ?? [], [data]);


    // const apiQuestions: IClassificationQuestion[] = useMemo(() => data ?? [], [data]);

    // const questions: IClassificationQuestion[] = useMemo(() => {
    //     // if (apiQuestions.length > 0) return apiQuestions;
    //     if (!USE_DUMMY_DATA) return [];
    //     // client-side filter so the tabs still behave with dummy data
    //     if (filter === 'all') return DUMMY_CLASSIFICATIONS;
    //     return DUMMY_CLASSIFICATIONS.filter(q => q.status === filter);
    // }, [apiQuestions, filter]);


    const handleAnswer = async (payload: IAnswerClassificationPayload) => {
        try {

            const { classificationId, ...rest } = payload;
            await answerMutation.mutateAsync({ classificationId, payload: rest });

            toast.success('Answer saved · record corrected');
        } catch (error: any) {
            toast.error(error.message || 'Something went wrong');
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteMutation.mutateAsync(id);
            toast.success('Clarification question deleted');
        } catch (error: any) {
            toast.error(error.message || 'Something went wrong');
        }
    };

    return (
        <div className="w-full px-4 pb-10 sm:px-6">
            {/* Header */}
            <header className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="flex items-center gap-3 text-2xl font-bold text-foreground">
                        <i className="fas fa-comments text-primary" />
                        Clarification Inbox
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                        The system asks instead of deciding. Your answer corrects the record and can become a learned rule.
                    </p>
                </div>

                <div className="flex w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-border bg-surface p-1 sm:w-auto">
                    {FILTER_TABS.map(tab => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setFilter(tab.key)}
                            className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${filter === tab.key
                                ? 'bg-primary text-inverse'
                                : 'text-muted hover:bg-sub-header hover:text-foreground'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </header>

            {/* Body */}
            {isLoading ? (
                <div className="flex flex-col gap-3">
                    {[0, 1, 2].map(i => (
                        <div key={i} className="h-36 animate-pulse rounded-xl border border-border bg-surface" />
                    ))}
                </div>
            ) : isError ? (
                <Card>
                    <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                        <i className="fas fa-triangle-exclamation text-2xl text-danger" />
                        <p className="text-sm text-muted">Could not load clarification questions.</p>
                        <Button variant="outline" onClick={() => refetch()} leftIcon="fas fa-rotate-right" className="cursor-pointer">
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            ) : questions.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
                        <i className="fas fa-circle-check text-2xl text-success" />
                        <p className="text-sm font-medium text-foreground">Nothing here for the {ROLE_LABELS[currentRole as UserRole] ?? currentRole} role.</p>
                        <p className="text-xs text-muted">New clarifications will appear here automatically.</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="flex flex-col gap-4">
                    {questions.map(q => (
                        <ClassificationCard
                            key={q._id}
                            question={q}
                            currentRole={currentRole as UserRole}
                            onAnswer={handleAnswer}
                            onDelete={handleDelete}
                            isAnswering={answerMutation.isPending}
                            isDeleting={deleteMutation.isPending}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default Classification;