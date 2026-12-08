// import { useState } from 'react';
// import BusTripAnalytics from './BusTripAnalytics';

// export type RangeType = 'today' | 'week' | 'month' | 'year' | 'custom';

// const RANGE_OPTIONS: { label: string; value: RangeType }[] = [
//     { label: 'Today', value: 'today' },
//     { label: 'This Week', value: 'week' },
//     { label: 'This Month', value: 'month' },
//     { label: 'This Year', value: 'year' },
//     { label: 'Custom', value: 'custom' },
// ];

// interface BusAnalyticsMainProps {
//     busId: string;
// }

// export default function BusAnalyticsMain({ busId }: BusAnalyticsMainProps) {
//     const [rangeType, setRangeType] = useState<RangeType>('month');
//     const [customStart, setCustomStart] = useState('');
//     const [customEnd, setCustomEnd] = useState('');

//     const dateParams = {
//         rangeType,
//         ...(rangeType === 'custom' && customStart && customEnd
//             ? { startDate: customStart, endDate: customEnd }
//             : {}),
//     };

//     return (
//         <div className="w-full flex flex-col gap-4">

//             {/* Header + Range Selector */}
//             <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface border border-border rounded-xl p-4 shadow-sm">
//                 <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
//                     <i className="fas fa-chart-line text-primary"></i>
//                     Analytics
//                 </h3>

//                 <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
//                     <div className="flex flex-wrap gap-1.5">
//                         {RANGE_OPTIONS.map((opt) => (
//                             <button
//                                 key={opt.value}
//                                 onClick={() => setRangeType(opt.value)}
//                                 className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
//                                     rangeType === opt.value
//                                         ? 'bg-primary text-white shadow-sm'
//                                         : 'bg-background border border-border text-muted hover:bg-surface hover:text-foreground'
//                                 }`}
//                             >
//                                 {opt.label}
//                             </button>
//                         ))}
//                     </div>

//                     {rangeType === 'custom' && (
//                         <div className="flex items-center gap-2">
//                             <input
//                                 type="date"
//                                 value={customStart}
//                                 onChange={(e) => setCustomStart(e.target.value)}
//                                 className="text-xs rounded-lg border border-border bg-background px-2 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
//                             />
//                             <span className="text-xs text-muted">to</span>
//                             <input
//                                 type="date"
//                                 value={customEnd}
//                                 onChange={(e) => setCustomEnd(e.target.value)}
//                                 className="text-xs rounded-lg border border-border bg-background px-2 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
//                             />
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* Trip Analytics */}
//             <BusTripAnalytics busId={busId} rangeType={rangeType} dateParams={dateParams} />

//             {/* Fuel Analytics will go here next */}

//         </div>
//     );
// }


import { useState } from 'react';
import BusTripAnalytics from './BusTripAnalytics';
import BusFuelAnalytics from './BusFuelAnalytics';

export type RangeType = 'today' | 'week' | 'month' | 'year' | 'custom';

const RANGE_OPTIONS: { label: string; value: RangeType }[] = [
    { label: 'Today', value: 'today' },
    { label: 'This Week', value: 'week' },
    { label: 'This Month', value: 'month' },
    { label: 'This Year', value: 'year' },
    { label: 'Custom', value: 'custom' },
];

interface BusAnalyticsMainProps {
    busId: string;
}

export default function BusAnalyticsMain({ busId }: BusAnalyticsMainProps) {
    const [rangeType, setRangeType] = useState<RangeType>('month');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');

    const dateParams = {
        rangeType,
        ...(rangeType === 'custom' && customStart && customEnd
            ? { startDate: customStart, endDate: customEnd }
            : {}),
    };

    return (
        <div className="w-full flex flex-col gap-4">

            {/* Header — plain underline, not a boxed card */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                    <i className="fas fa-chart-line text-primary"></i>
                    Analytics
                </h3>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    <div className="flex flex-wrap gap-1.5">
                        {RANGE_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                onClick={() => setRangeType(opt.value)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                                    rangeType === opt.value
                                        ? 'bg-primary text-white shadow-sm'
                                        : 'bg-background border border-border text-muted hover:bg-surface hover:text-foreground'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    {rangeType === 'custom' && (
                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                value={customStart}
                                onChange={(e) => setCustomStart(e.target.value)}
                                className="text-xs rounded-lg border border-border bg-background px-2 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                            <span className="text-xs text-muted">to</span>
                            <input
                                type="date"
                                value={customEnd}
                                onChange={(e) => setCustomEnd(e.target.value)}
                                className="text-xs rounded-lg border border-border bg-background px-2 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Trip Analytics */}
            <BusTripAnalytics busId={busId} rangeType={rangeType} dateParams={dateParams} />

            {/* Fuel Analytics */}
            <BusFuelAnalytics busId={busId} rangeType={rangeType} dateParams={dateParams} />

        </div>
    );
}