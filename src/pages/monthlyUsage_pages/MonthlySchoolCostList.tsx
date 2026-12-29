import { useLocation, useNavigate } from 'react-router-dom';
import { useGetAllSchoolsCostSummary } from '../../api_services/monthlyUsage_api/monthlyUsageApi';

// interface MonthlySchoolCostListProps {
//     month: string;
//     version: "free" | "paid";
// }

// const MonthlySchoolCostList = ({ month, version }: MonthlySchoolCostListProps) => {
//     const location = useLocation();
//     const navigate = useNavigate();

//     const { data, isLoading } = useGetAllSchoolsCostSummary(month, version);


interface MonthlySchoolCostListProps {
    month: string;
    version: "free" | "paid";
    instanceType: string;
}

const MonthlySchoolCostList = ({ month, version, instanceType }: MonthlySchoolCostListProps) => {
    const location = useLocation();
    const navigate = useNavigate();

    const { data, isLoading } = useGetAllSchoolsCostSummary(month, version, instanceType);

    const goToSchool = (schoolId: string) => {
        navigate(`${location.pathname}/single?schoolId=${schoolId}`);
    };

    return (
        <div className="bg-surface border border-border rounded-xl p-4 sm:p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <i className="fas fa-magnifying-glass-chart text-primary text-xs"></i>
                School-wise cost
            </h2>

            {isLoading ? (
                <div className="space-y-2 animate-pulse">
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="h-11 rounded-lg bg-border/60"></div>
                    ))}
                </div>
            ) : !data?.schools?.length ? (
                // <p className="text-sm text-muted py-4 text-center">No schools found.</p>

                <div className="h-40 rounded-lg bg-background/30 border border-border/70 flex flex-col items-center justify-center gap-2.5">
                    <div className="w-11 h-11 rounded-full bg-primary-soft flex items-center justify-center">
                        <i className="fas fa-school-circle-xmark text-primary text-base"></i>
                    </div>
                    <p className="text-sm text-muted">No schools found.</p>
                </div>
            ) : (
                <>
                    {/* Table — sm and up */}
                    <div className="hidden sm:block rounded-lg border border-border/70 overflow-hidden">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-background/40 border-b border-border text-left text-[11px] text-muted uppercase tracking-wide">
                                    <th className="px-3.5 py-2.5 text-foreground font-medium w-14">S.No</th>
                                    <th className="px-3.5 py-2.5 text-foreground font-medium">School</th>
                                    <th className="px-3.5 py-2.5 text-foreground font-medium text-right">Total Cost</th>
                                    <th className="px-3.5 py-2.5 text-foreground font-medium text-right w-28">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/70">
                                {data.schools.map((school, idx) => (
                                    <tr key={school.schoolId} className="hover:bg-background/30 transition-colors">
                                        <td className="px-3.5 py-2.5 text-muted font-medium">{idx + 1}</td>
                                        <td className="px-3.5 py-2.5 text-foreground font-medium">{school.schoolName}</td>
                                        <td className="px-3.5 py-2.5 text-right font-medium text-foreground">
                                            ₹{school.totalCostINR.toFixed(2)}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-right">
                                            <button
                                                onClick={() => goToSchool(school.schoolId)}
                                                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-primary-soft text-primary hover:opacity-80 transition-opacity"
                                            >
                                                <i className="fas fa-eye text-[10px]"></i>
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Cards — mobile only */}
                    <div className="sm:hidden space-y-2">
                        {data.schools.map((school, idx) => (
                            <div
                                key={school.schoolId}
                                className="rounded-lg border border-border/70 bg-background/30 p-3 flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="text-[11px] text-muted shrink-0 w-5">{idx + 1}</span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-foreground truncate">{school.schoolName}</p>
                                        <p className="text-xs font-mono text-muted">₹{school.totalCostINR.toFixed(2)}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => goToSchool(school.schoolId)}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-primary-soft text-primary shrink-0"
                                >
                                    <i className="fas fa-eye text-[10px]"></i>
                                    View
                                </button>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default MonthlySchoolCostList;