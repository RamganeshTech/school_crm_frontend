import { useSelector } from "react-redux";
import { type RootState } from "../../../features/store/store";
import { useCurrentStudent } from "../../../hooks/useCurrentStudent";
import LiveBusTrackingMap from "./LiveBusTrackingMap";
import { useGetStudentById } from "../../../api_services/student_api/studentMainApi";
import { useLiveBusLocation } from "../../../api_services/transport_api/locationLogApi";

function StatusCard({ icon, title, subtitle }: { icon: string; title: string; subtitle: string }) {
    return (
        <div className="w-full h-[300px] sm:h-[400px] rounded-xl border border-dashed border-border bg-surface flex flex-col items-center justify-center gap-3 text-center px-4">
            <div className="w-14 h-14 rounded-full bg-background border border-border flex items-center justify-center text-muted text-2xl">
                <i className={icon}></i>
            </div>
            <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="text-xs text-muted mt-1 max-w-xs">{subtitle}</p>
            </div>
        </div>
    );
}

export default function BusTrackerParent() {
    const { schoolId } = useSelector((state: RootState) => state.auth);
    const { studentId } = useCurrentStudent();

    const { data: rawData, isLoading: isStudentLoading, isError: isStudentError } = useGetStudentById(studentId!);

    // busId is NOT populated here — it's the raw ObjectId string
    const busId = rawData?.busId._id;

    const { data: liveLocationData, isLoading: isLiveLoading } = useLiveBusLocation(busId, !!busId);

    const renderContent = () => {
        if (isStudentLoading) {
            return (
                <div className="w-full h-[300px] sm:h-[400px] flex items-center justify-center bg-surface rounded-xl border border-border">
                    <i className="fas fa-circle-notch fa-spin text-primary text-2xl"></i>
                </div>
            );
        }

        if (isStudentError || !busId) {
            return (
                <StatusCard
                    icon="fas fa-bus"
                    title="No bus assigned"
                    subtitle="This student does not have a bus assigned yet. Contact the school office if this seems incorrect."
                />
            );
        }

        if (isLiveLoading) {
            return (
                <div className="w-full h-[300px] sm:h-[400px] flex items-center justify-center bg-surface rounded-xl border border-border">
                    <i className="fas fa-circle-notch fa-spin text-primary text-2xl"></i>
                </div>
            );
        }

        if (!liveLocationData?.ongoing || !liveLocationData?.tripId) {
            return (
                <StatusCard
                    icon="fas fa-route"
                    title="No trip in progress"
                    subtitle="The bus hasn't started today's trip yet. This page will update automatically once tracking begins."
                />
            );
        }

        return (
            <div className="w-full rounded-xl border border-border overflow-hidden shadow-sm">
                <LiveBusTrackingMap
                    tripId={liveLocationData.tripId}
                    busId={busId}
                    schoolId={schoolId!}
                />
            </div>
        );
    };

    return (
        <div className="w-full h-full flex flex-col gap-3 bg-background overflow-hidden">

            {/* FLAT HEADER (matches other module pages) */}
            <header className="shrink-0 px-4 lg:px-6 py-2 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface z-10 shadow-sm">
                <div>
                    <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-bus text-primary"></i>
                        Bus Tracker
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">Track your child's bus location live during the trip.</p>
                </div>
            </header>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-2 sm:p-4">
                {renderContent()}
            </div>
        </div>
    );
}