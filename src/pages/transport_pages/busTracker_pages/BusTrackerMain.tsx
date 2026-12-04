import { useAuthData } from '../../../hooks/useAuthData';
import BusTracker from './BusTracker';

export default function BusTrackerMain() {
    const { currentRole, busId } = useAuthData();

    if (currentRole !== "driver") {
        return (
            <div className="w-full flex items-center justify-center p-8 text-muted text-sm">
                This section is only accessible to drivers.
            </div>
        );
    }

    if (!busId) {
        return (
            <div className="w-full flex items-center justify-center p-8 text-danger text-sm">
                No bus assigned to this driver account.
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col gap-3 bg-background overflow-hidden">

            {/* FLAT HEADER (Matches Class Configuration style) */}
            <header className="shrink-0 px-4 lg:px-6 py-2 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface z-10 shadow-sm">
                <div>
                    <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-bus text-primary"></i>
                        Bus Tracker
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">Start or end your trip and track your live location.</p>
                </div>
            </header>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
                <BusTracker busId={busId} />
            </div>
        </div>
    );
}