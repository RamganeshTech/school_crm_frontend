import { useMemo, useState } from "react";
import { useDeleteDetectionRule, useGetAllDetectionRules, type IDetectionRule, type IDetectionRuleFilters } from "../../../api_services/transport_api/transportDetectionRuleApi";
import { Button } from "../../../shared/ui/Button";
import { toast } from "../../../shared/ui/ToastContext";
import { SearchSelect, type SelectOption } from "../../../shared/ui/SearchSelect";

const CATEGORY_LABELS: Record<string, string> = {
    bus_phone_mismatch: "Bus/Phone mismatch",
    break_overrun: "Break overrun",
    duplicate_trip: "Duplicate trip",
    fuel_mismatch: "Fuel mismatch",
    odometer_gap: "Odometer gap",
    gate_mismatch: "Gate mismatch",
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const formatCategory = (category?: string) => {
    if (!category) return "Any category";
    return CATEGORY_LABELS[category] ?? category.replace(/_/g, " ");
};

const formatDate = (iso?: string) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const RuleCardSkeleton = () => (
    <div className="animate-pulse rounded-xl border border-border-soft bg-surface p-4 sm:p-5">
        <div className="h-4 w-2/3 rounded bg-sub-header" />
        <div className="mt-3 h-3 w-1/3 rounded bg-sub-header" />
        <div className="mt-4 flex gap-2">
            <div className="h-6 w-16 rounded-full bg-sub-header" />
            <div className="h-6 w-20 rounded-full bg-sub-header" />
        </div>
    </div>
);

interface DeleteConfirmProps {
    rule: IDetectionRule;
    onCancel: () => void;
    onConfirm: () => void;
    isDeleting: boolean;
}

const DeleteConfirmModal = ({ rule, onCancel, onConfirm, isDeleting }: DeleteConfirmProps) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
        <div className="w-full max-w-sm rounded-xl bg-surface p-5 shadow-xl border border-border-default">
            <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50">
                    <i className="fas fa-trash-alt text-danger text-sm" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">Delete this rule?</h3>
                    <p className="mt-1 text-sm text-muted line-clamp-3">{rule.description}</p>
                    {rule.hits > 0 && (
                        <p className="mt-2 text-xs text-warning">
                            This rule has fired {rule.hits} time{rule.hits === 1 ? "" : "s"}. Deleting it won't undo past auto-classifications.
                        </p>
                    )}
                </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={onCancel} disabled={isDeleting}>
                    Cancel
                </Button>
                <Button variant="danger" size="sm" onClick={onConfirm} isLoading={isDeleting} leftIcon="fas fa-trash-alt">
                    Delete rule
                </Button>
            </div>
        </div>
    </div>
);

const RuleCard = ({
    rule,
    onDeleteClick,
}: {
    rule: IDetectionRule;
    onDeleteClick: (rule: IDetectionRule) => void;
}) => {
    const createdByName =
        typeof rule.createdBy === "object" && rule.createdBy !== null ? rule.createdBy.userName : undefined;
    const sourceQuestion =
        typeof rule.createdFromQuestionId === "object" && rule.createdFromQuestionId !== null
            ? rule.createdFromQuestionId.title
            : undefined;

    return (
        <div className="group rounded-xl border border-border-soft bg-surface p-4 sm:p-5 transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${rule.active
                                    ? "bg-success/10 text-success"
                                    : "bg-sub-header text-muted"
                                }`}
                        >
                            <i className={`fas ${rule.active ? "fa-circle-check" : "fa-circle-pause"} text-[10px]`} />
                            {rule.active ? "Active" : "Inactive"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                            <i className="fas fa-tag text-[10px]" />
                            {formatCategory(rule.match?.category)}
                        </span>
                    </div>

                    <p className="mt-2.5 text-sm font-medium text-foreground leading-snug">
                        {rule.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                            <i className="fas fa-bullseye text-[10px]" />
                            {rule.hits} hit{rule.hits === 1 ? "" : "s"}
                        </span>
                        {rule.match?.dayOfWeek && rule.match.dayOfWeek.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                                <i className="fas fa-calendar-day text-[10px]" />
                                {rule.match.dayOfWeek.map((d) => DAY_LABELS[d]).join(", ")}
                            </span>
                        )}
                        {rule.match?.busId && (
                            <span className="inline-flex items-center gap-1">
                                <i className="fas fa-bus text-[10px]" />
                                Bus-scoped
                            </span>
                        )}
                        {createdByName && (
                            <span className="inline-flex items-center gap-1">
                                <i className="fas fa-user text-[10px]" />
                                {createdByName}
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                            <i className="fas fa-clock text-[10px]" />
                            {formatDate(rule.createdAt)}
                        </span>
                    </div>

                    {rule.outcome && (
                        <div className="mt-3 rounded-lg bg-sub-header px-3 py-2">
                            <p className="text-xs text-muted">
                                <span className="font-medium text-foreground">Applies: </span>
                                {rule.outcome}
                            </p>
                        </div>
                    )}

                    {sourceQuestion && (
                        <p className="mt-2 truncate text-xs text-muted italic">
                            Learned from: "{sourceQuestion}"
                        </p>
                    )}
                </div>

                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDeleteClick(rule)}
                    aria-label="Delete rule"
                    className="shrink-0 hover:text-danger"
                >
                    <i className="fas fa-trash-alt" />
                </Button>
            </div>
        </div>
    );
};

 const TransportDetectionRule = () => {
    const [filters, setFilters] = useState<IDetectionRuleFilters>({});
    const [ruleToDelete, setRuleToDelete] = useState<IDetectionRule | null>(null);

    const { data: rules, isLoading, isError, error } = useGetAllDetectionRules(filters);
    const deleteMutation = useDeleteDetectionRule();

    const STATUS_OPTIONS: SelectOption[] = [
        { label: "All statuses", value: "" },
        { label: "Active only", value: "true" },
        { label: "Inactive only", value: "false" },
    ];

    const categories = useMemo(() => {
        const set = new Set<string>();
        (rules ?? []).forEach((r) => {
            if (r.match?.category) set.add(r.match.category);
        });
        return Array.from(set);
    }, [rules]);

    const activeCount = rules?.filter((r) => r.active).length ?? 0;

    const handleDelete = async () => {
        if (!ruleToDelete) return;
        try {
            await deleteMutation.mutateAsync(ruleToDelete._id);
            toast.success("Detection rule deleted");
            setRuleToDelete(null);
        } catch (err: any) {
            toast.error(err.message || "Something went wrong");
        }
    };

    return (
        <div className="w-full px-4 pb-10 sm:px-6">
            {/* Header */}
            <header className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-brain text-primary"></i>
                        Learned detection rules
                    </h1>
                    <p className="text-sm text-muted mt-1">
                        Patterns auto-applied from past clarification answers
                        {rules && (
                            <>
                                {" "}· {rules.length} rule{rules.length === 1 ? "" : "s"} · {activeCount} active
                            </>
                        )}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <div className="w-full sm:w-44">
                        <SearchSelect
                            options={STATUS_OPTIONS}
                            value={filters.active === undefined ? "" : String(filters.active)}
                            onChange={(option) =>
                                setFilters((f) => ({
                                    ...f,
                                    active: option.value === "" ? undefined : option.value === "true",
                                }))
                            }
                            placeholder="All statuses"
                            isClearable={false}
                        />
                    </div>

                    <div className="w-full sm:w-52">
                        <SearchSelect
                            options={[
                                { label: "All categories", value: "" },
                                ...categories.map((c) => ({ label: formatCategory(c), value: c })),
                            ]}
                            value={filters.category ?? ""}
                            onChange={(option) =>
                                setFilters((f) => ({ ...f, category: option.value === "" ? undefined : String(option.value) }))
                            }
                            placeholder="All categories"
                            isClearable={false}
                        />
                    </div>
                </div>
            </header>

            {/* Body */}
            {isLoading && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <RuleCardSkeleton key={i} />
                    ))}
                </div>
            )}

            {isError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
                    <i className="fas fa-triangle-exclamation text-danger text-lg" />
                    <p className="mt-2 text-sm font-medium text-foreground">Couldn't load detection rules</p>
                    <p className="text-xs text-muted mt-1">{(error as any)?.message}</p>
                </div>
            )}

            {!isLoading && !isError && rules && rules.length === 0 && (
                <div className="rounded-xl border border-dashed border-border-default bg-surface p-10 text-center">
                    <i className="fas fa-brain text-muted text-2xl"></i>
                    <p className="mt-3 text-sm font-medium text-foreground">No learned rules yet</p>
                    <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
                        Rules appear here once someone answers a clarification question and marks it to be remembered.
                    </p>
                </div>
            )}

            {!isLoading && !isError && rules && rules.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {rules.map((rule) => (
                        <RuleCard key={rule._id} rule={rule} onDeleteClick={setRuleToDelete} />
                    ))}
                </div>
            )}

            {ruleToDelete && (
                <DeleteConfirmModal
                    rule={ruleToDelete}
                    onCancel={() => setRuleToDelete(null)}
                    onConfirm={handleDelete}
                    isDeleting={deleteMutation.isPending}
                />
            )}
        </div>
    );
};


export default TransportDetectionRule;