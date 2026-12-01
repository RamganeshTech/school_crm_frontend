import React, { useState } from 'react';
import { useActivateUnlockCode , useManualActivateModulesOnline } from '../../../api_services/student_api/studentRecordApi'; // Adjust path
import { toast } from '../../../shared/ui/ToastContext';
import { AVAILABLE_MODULES } from '../../../constants/constants';
import { Button } from '../../../shared/ui/Button';
import InfoTooltip from '../../../shared/ui/InfoToolTip';

interface OfflineActivationModalProps {
    isOpen: boolean;
    onClose: () => void;
    studentId: string;
     academicYear: string;
    unlockedModules?: string[];
    // --- New Audit Props ---
    lastActivationCode?: string | null;
    lastActivationCodeGeneratedAt?: string | Date | null;
    lastActivatedBy?: string | null;
}

export default function OfflineKeyActivationCard({
    isOpen,
    onClose,
    studentId,
    academicYear,
    unlockedModules = [],
    lastActivationCode,
    lastActivationCodeGeneratedAt,
    lastActivatedBy
}: OfflineActivationModalProps) {
    // const [activationCode, setActivationCode] = useState('');
    // const activateMutation = useActivateUnlockCode();

     const [activationCode, setActivationCode] = useState('');
    const [showManualPanel, setShowManualPanel] = useState(false);
    const [selectedModules, setSelectedModules] = useState<string[]>([]);
    const activateMutation = useActivateUnlockCode();
    const manualActivateMutation = useManualActivateModulesOnline();

    if (!isOpen) return null;

    const handleActivate = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!activationCode.trim()) {
            toast.error("Please enter a valid activation code.");
            return;
        }

        try {
            await activateMutation.mutateAsync({
                code: activationCode.trim(),
                studentId: studentId
            });
            toast.success("Modules activated successfully!");
            setActivationCode(''); // Clear on success
            onClose(); // Close the modal automatically
        } catch (error: any) {
            toast.error(error.message || "Failed to activate modules.");
        }
    };

        const toggleModuleSelection = (value: string) => {
        setSelectedModules(prev =>
            prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
        );
    };

    const handleManualActivate = async () => {
        if (selectedModules.length === 0) {
            toast.error("Select at least one module to unlock.");
            return;
        }
        try {
            await manualActivateMutation.mutateAsync({ studentId, academicYear, modules: selectedModules });
            toast.success("Modules activated successfully!");
            setSelectedModules([]);
            setShowManualPanel(false);
            onClose();
        } catch (error: any) {
            toast.error(error.message || "Failed to activate modules.");
        }
    };


    // Helper to format the audit date nicely
    const formatDateTime = (dateVal?: string | Date | null) => {
        if (!dateVal) return 'N/A';
        return new Date(dateVal).toLocaleString('en-IN', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            {/* Modal Container */}
            <div className="bg-surface w-full max-w-lg max-h-[90vh] rounded-2xl shadow-2xl border border-border overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="flex items-start justify-between px-6 py-5 border-b border-border bg-background/50 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center border border-primary/20 shrink-0">
                            <i className="fas fa-shield-alt text-lg"></i>
                        </div>
                        <div>
                            <h3 className="font-bold text-foreground text-lg">Offline Activation</h3>
                            <p className="text-xs text-muted mt-0.5">Unlock desktop features for this student.</p>
                        </div>
                    {/* </div>
                    <button
                        onClick={onClose}
                        disabled={activateMutation.isPending}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:bg-border/50 hover:text-foreground transition-colors"
                    >
                        <i className="fas fa-times"></i>
                    </button>
                </div> */}


 </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <Button
                            type="button"
                            onClick={() => setShowManualPanel(prev => !prev)}
                            disabled={activateMutation.isPending || manualActivateMutation.isPending}
                            // className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wide border transition-colors
                            //     ${showManualPanel ? 'bg-primary text-white border-primary' : 'bg-background text-muted border-border hover:border-primary/50 hover:text-primary'}`}
                        >
                            <i className="fas fa-unlock-alt mr-1.5"></i>
                            Unlock Manually
                        </Button>
                        <button
                            onClick={onClose}
                            disabled={activateMutation.isPending || manualActivateMutation.isPending}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:bg-border/50 hover:text-foreground transition-colors"
                        >
                            <i className="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                {/* Body (Scrollable if content gets too tall) */}
                <div className="px-6 py-5 space-y-3 overflow-y-auto custom-scrollbar">

                    {/* Active Modules Display */}
                    <div className="bg-background p-4 rounded-xl border border-border">
                        {/* <span className="text-[10px] font-bold text-muted uppercase tracking-wider mb-2 block">
                            Currently Active Modules
                        </span> */}

                        <div className='flex items-center  justify-between'>
                            <span className="text-[10px] font-bold text-muted uppercase tracking-wider mb-2 block">
                                Currently Active Modules
                            </span>

                            <InfoTooltip description='To unlock more modules please pay the remaining fee' />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {unlockedModules.length === 0 ? (
                                <span className="text-xs font-medium text-muted">No modules currently unlocked.</span>
                            ) : (
                                unlockedModules.map(modValue => {
                                    const modLabel = AVAILABLE_MODULES.find(m => m.value === modValue)?.label || modValue;
                                    return (
                                        <span
                                            key={modValue}
                                            className="px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide bg-primary-soft text-primary border border-primary/20 shadow-sm flex items-center gap-1.5"
                                        >
                                            <i className="fas fa-check text-[9px] opacity-70"></i>
                                            {modLabel}
                                        </span>
                                    );
                                })
                            )}
                        </div>
                    </div>

                     {showManualPanel && (
                        <div className="bg-background p-4 rounded-xl border border-primary/30 space-y-3 animate-in fade-in slide-in-from-top-1 duration-150">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Select Modules to Unlock</span>
                                <InfoTooltip description="Manually grant access without an activation code" />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {AVAILABLE_MODULES.map(mod => {
                                    const isAlreadyUnlocked = unlockedModules.includes(mod.value);
                                    const isSelected = selectedModules.includes(mod.value);
                                    return (
                                        <button
                                            key={mod.value}
                                            type="button"
                                            disabled={isAlreadyUnlocked || manualActivateMutation.isPending}
                                            onClick={() => toggleModuleSelection(mod.value)}
                                            className={`px-3 cursor-pointer py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wide border transition-all
                                                ${isAlreadyUnlocked ? 'bg-border/30 text-muted border-border cursor-not-allowed opacity-60'
                                                    : isSelected ? 'bg-primary text-white border-primary shadow-sm'
                                                        : 'bg-surface text-foreground border-border hover:border-primary/50'}`}
                                        >
                                            {isAlreadyUnlocked && <i className="fas fa-check mr-1.5 text-[9px]"></i>}
                                            {mod.label}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="flex justify-end pt-1">
                                <Button type="button" variant="primary" onClick={handleManualActivate} isLoading={manualActivateMutation.isPending} leftIcon="fas fa-unlock">
                                    Save & Activate
                                </Button>
                            </div>
                        </div>
                    )}


                    {/* 🌟 NEW: Audit Trail / Last Activation Info */}
                    {lastActivationCode && (
                        <div className="bg-background p-4 rounded-xl border border-border flex flex-col gap-3">
                            <span className="text-[10px] font-bold text-muted uppercase tracking-wider  flex items-center gap-1.5">
                                <i className="fas fa-history"></i> Last Activation Record
                            </span>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface p-3 rounded-lg border border-border/50">
                                <div>
                                    <p className="text-[10px] text-muted uppercase font-bold mb-1">Generated By</p>
                                    <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                                        <i className="fas fa-user-circle text-primary/70"></i>
                                        {lastActivatedBy || 'System / Admin'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-muted uppercase font-bold mb-1">Date & Time</p>
                                    <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                                        <i className="fas fa-clock text-primary/70"></i>
                                        {formatDateTime(lastActivationCodeGeneratedAt)}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-[10px] text-muted uppercase font-bold mb-1">Used Code</p>
                                <div className="bg-surface border border-border/70 rounded-lg p-2.5 text-[10px] font-mono text-muted break-all shadow-inner max-h-16 overflow-y-auto custom-scrollbar">
                                    {lastActivationCode}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Input Form */}
                    <form id="activation-form" onSubmit={handleActivate} className="space-y-3 pt-2">
                        <label className="text-sm font-bold text-foreground ml-1">
                            Enter New Activation Code <span className="text-status-danger">*</span>
                        </label>
                        <div className="relative">
                            <div className="absolute left-3 top-3.5 text-muted">
                                <i className="fas fa-key"></i>
                            </div>
                            <textarea
                                value={activationCode}
                                onChange={(e) => setActivationCode(e.target.value)}
                                disabled={activateMutation.isPending}
                                placeholder="Paste the exact DG... activation code here"
                                className="w-full bg-background border border-border text-foreground rounded-xl pl-9 pr-4 py-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all shadow-inner min-h-[90px] resize-y custom-scrollbar"
                                required
                            />
                        </div>
                    </form>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-background/50 border-t border-border flex items-center justify-end gap-3 shrink-0">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onClose}
                        disabled={activateMutation.isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        form="activation-form"
                        type="submit"
                        variant="primary"
                        isLoading={activateMutation.isPending}
                        leftIcon="fas fa-unlock"
                    >
                        Verify & Activate
                    </Button>
                </div>

            </div>
        </div>
    );
}