import  { useState } from 'react';
import { SearchSelect } from '../../../shared/ui/SearchSelect';
import { Button } from '../../../shared/ui/Button';
import { toast } from '../../../shared/ui/ToastContext';
import { useGetBusDropDown } from '../../../api_services/transport_api/busApi';
import { useAssignBus } from '../../../api_services/student_api/studentMainApi';

interface StudentBusTabProps {
    studentId: string;
    schoolId: string;
    currentBusId?: { _id: string; registrationNo: string } | string;
    isParent: boolean;
}

export default function StudentBusTab({ studentId, schoolId, currentBusId, isParent }: StudentBusTabProps) {
    const populatedBus = typeof currentBusId === 'object' ? currentBusId : null;

    // --- PARENT VIEW: label only, no select, no save ---
    if (isParent) {
        return (
            <section className="max-w-md">
                <h3 className="text-sm font-bold text-primary border-b border-border pb-1.5 mb-4 uppercase tracking-wider flex items-center gap-2">
                    <i className="fas fa-bus"></i> Bus Assignment
                </h3>
                <div className="flex flex-col">
                    <span className="text-[10px] text-muted font-bold uppercase tracking-wider mb-0.5">Assigned Bus</span>
                    <span className="text-sm font-semibold text-foreground">
                        {populatedBus?.registrationNo || <span className="text-muted/40 font-normal italic">Not assigned</span>}
                    </span>
                </div>
            </section>
        );
    }

    // --- STAFF/ADMIN VIEW: search select + assign ---
    const { data: buses, isLoading } = useGetBusDropDown({ schoolId });
    const assignBusMutation = useAssignBus();

    const [selectedBusId, setSelectedBusId] = useState<string>(populatedBus?._id || '');

    const busOptions = (buses || [])
        .filter((bus: any) => bus && bus._id)
        .map((bus: any) => ({
            label: bus.registrationNo || 'Unnamed Bus',
            value: bus._id
        }));

    const handleAssign = async () => {
        if (!selectedBusId) {
            toast.error("Please select a bus");
            return;
        }
        try {
            await assignBusMutation.mutateAsync({ studentId, busId: selectedBusId });
            toast.success("Bus assigned successfully!");
        } catch (error: any) {
            toast.error(error.message || "Failed to assign bus");
        }
    };

    return (
        <section className="max-w-md">
            <h3 className="text-sm font-bold text-primary border-b border-border pb-1.5 mb-4 uppercase tracking-wider flex items-center gap-2">
                <i className="fas fa-bus"></i> Bus Assignment
            </h3>
            <div className="flex flex-col gap-3">
                <SearchSelect
                    options={busOptions}
                    value={selectedBusId}
                    onChange={(opt: any) => setSelectedBusId(opt?.value)}
                    placeholder={isLoading ? "Loading buses..." : "Select a bus"}
                />
                <Button
                    variant="primary"
                    size="sm"
                    onClick={handleAssign}
                    isLoading={assignBusMutation.isPending}
                    leftIcon="fas fa-check"
                >
                    Assign Bus
                </Button>
            </div>
        </section>
    );
}