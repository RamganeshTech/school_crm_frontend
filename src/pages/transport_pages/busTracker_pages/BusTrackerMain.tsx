// import { useAuthData } from '../../../hooks/useAuthData';
// import BusTracker from './BusTracker';

// export default function BusTrackerMain() {
//     const { currentRole, busId } = useAuthData();

//     if (currentRole !== "driver") {
//         return (
//             <div className="w-full flex items-center justify-center p-8 text-muted text-sm">
//                 This section is only accessible to drivers.
//             </div>
//         );
//     }

//     if (!busId) {
//         return (
//             <div className="w-full flex items-center justify-center p-8 text-danger text-sm">
//                 No bus assigned to this driver account.
//             </div>
//         );
//     }

//     return (
//         <div className="w-full h-full flex flex-col gap-3 bg-background overflow-hidden">

//             {/* FLAT HEADER (Matches Class Configuration style) */}
//             <header className="shrink-0 px-4 lg:px-6 py-2 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface z-10 shadow-sm">
//                 <div>
//                     <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-3">
//                         <i className="fas fa-bus text-primary"></i>
//                         Bus Tracker
//                     </h1>
//                     <p className="text-xs lg:text-sm text-muted mt-1">Start or end your trip and track your live location.</p>
//                 </div>
//             </header>

//             {/* Content */}
//             <div className="flex-1 overflow-y-auto">
//                 <BusTracker busId={busId} />
//             </div>
//         </div>
//     );
// }


import { useNavigate } from 'react-router-dom';
import { useAuthData } from '../../../hooks/useAuthData';
import { Button } from '../../../shared/ui/Button';
import BusTracker from './BusTracker';
import { useGetSingleUser } from '../../../api_services/auth_api/authApi';

export default function BusTrackerMain() {
    const { currentRole, busId , userId } = useAuthData();
    const navigate = useNavigate()

    const { data: userData } = useGetSingleUser(userId!);
    const busRegistrationNo = (userData?.busId as any)?.registrationNo;

    const isDriver = currentRole === "driver";

    return (
        <div className="w-full h-full flex flex-col gap-3 bg-background overflow-hidden">

            {/* FLAT HEADER (Matches Class Configuration style) */}
                       <header className="shrink-0 px-4 lg:px-6 py-2 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface z-10 shadow-sm">
                <div>
                    <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-3">
                        <i className="fas fa-bus text-primary"></i>
                        Bus Tracker
                        {busRegistrationNo && (
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-soft text-primary">
                                {busRegistrationNo}
                            </span>
                        )}
                    </h1>

                    <p className="text-xs lg:text-sm text-muted mt-1">Start or end your trip and track your live location.</p>
                </div>
            </header>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
                {!isDriver ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                        <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mb-4 text-muted text-2xl shadow-sm">
                            <i className="fas fa-user-lock"></i>
                        </div>
                        <h3 className="text-lg font-medium text-foreground mb-2">Access Restricted</h3>
                        <p className="text-muted text-sm max-w-sm">
                            This section is only accessible to drivers.
                        </p>
                    </div>
                ) : !busId ? (
                     <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                        <div className="w-16 h-16 rounded-full bg-surface/10 border border-border/20 flex items-center justify-center mb-4 text-primary text-2xl shadow-sm">
                            <i className="fas fa-ban"></i>
                        </div>
                        <h3 className="text-lg font-medium text-foreground mb-2">No Bus Assigned</h3>
                        <p className="text-muted text-sm max-w-sm mb-4">
                            Your account isn't linked to a bus yet. Contact your school administrator to get one assigned.
                        </p>
                        <Button variant="outline" leftIcon="fas fa-user" onClick={() => navigate('/dashboard/profile')}>
                            Go to Profile
                        </Button>
                    </div>
                ) : (
                    <BusTracker busId={busId} />
                )}
            </div>
        </div>
    );
}