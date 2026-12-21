import { useEffect, useRef, useState } from "react";
import { useMap } from "react-leaflet";

type SearchResult = { display_name: string; lat: string; lon: string };

export function FlyToLocation({ target }: { target: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (target) map.flyTo(target, 16);
    }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
    return null;
}

export function MapSearchBox({ onSelect }: { onSelect: (lat: number, lng: number, label: string) => void }) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (query.trim().length < 3) { setResults([]); return; }
        setLoading(true);
        debounceRef.current = setTimeout(async () => {
            try {
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`
                );
                const data: SearchResult[] = await res.json();
                setResults(data);
                setOpen(true);
            } catch {
                setResults([]);
            } finally {
                setLoading(false);
            }
        }, 400);
        return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    }, [query]);

    return (
        <div className="absolute top-2 left-2 right-2 z-[1000]">
            <div className="relative">
                <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => results.length > 0 && setOpen(true)}
                    placeholder="Search for a place or address..."
                    className="w-full text-sm rounded-lg border border-border bg-surface px-3 py-1.5 pr-8 shadow-sm outline-none focus:border-primary"
                />
                {loading && <i className="fas fa-spinner fa-spin absolute right-2.5 top-1/2 -translate-y-1/2 text-muted text-xs"></i>}
            </div>
            {open && results.length > 0 && (
                <div className="mt-1 max-h-48 overflow-auto rounded-lg border border-border bg-surface shadow-lg">
                    {results.map((r, i) => (
                        <button
                            type="button"
                            key={i}
                            onClick={() => { onSelect(parseFloat(r.lat), parseFloat(r.lon), r.display_name); setQuery(r.display_name); setOpen(false); }}
                            className="block w-full text-left px-3 py-1.5 text-xs text-foreground hover:bg-primary/10 border-b border-border last:border-0"
                        >
                            {r.display_name}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}