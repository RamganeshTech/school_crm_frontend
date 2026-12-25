// import { useEffect, useRef, useState } from "react";
// import { useMap } from "react-leaflet";

// type SearchResult = { display_name: string; lat: string; lon: string };

// export function FlyToLocation({ target }: { target: [number, number] | null }) {
//     const map = useMap();
//     useEffect(() => {
//         if (target) map.flyTo(target, 16);
//     }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
//     return null;
// }

// export function MapSearchBox({ onSelect }: { onSelect: (lat: number, lng: number, label: string) => void }) {
//     const [query, setQuery] = useState("");
//     const [results, setResults] = useState<SearchResult[]>([]);
//     const [loading, setLoading] = useState(false);
//     const [open, setOpen] = useState(false);
//     const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

//     useEffect(() => {
//         if (debounceRef.current) clearTimeout(debounceRef.current);
//         if (query.trim().length < 3) { setResults([]); return; }
//         setLoading(true);
//         debounceRef.current = setTimeout(async () => {
//             try {
//                 const res = await fetch(
//                     `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`
//                 );
//                 const data: SearchResult[] = await res.json();
//                 setResults(data);
//                 setOpen(true);
//             } catch {
//                 setResults([]);
//             } finally {
//                 setLoading(false);
//             }
//         }, 400);
//         return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
//     }, [query]);

//     return (
//         <div className="absolute top-2 left-2 right-2 z-[1000]">
//             <div className="relative">
//                 <input
//                     value={query}
//                     onChange={(e) => setQuery(e.target.value)}
//                     onFocus={() => results.length > 0 && setOpen(true)}
//                     placeholder="Search for a place or address..."
//                     className="w-full text-sm rounded-lg border border-border bg-surface px-3 py-1.5 pr-8 shadow-sm outline-none focus:border-primary"
//                 />
//                 {loading && <i className="fas fa-spinner fa-spin absolute right-2.5 top-1/2 -translate-y-1/2 text-muted text-xs"></i>}
//             </div>
//             {open && results.length > 0 && (
//                 <div className="mt-1 max-h-48 overflow-auto rounded-lg border border-border bg-surface shadow-lg">
//                     {results.map((r, i) => (
//                         <button
//                             type="button"
//                             key={i}
//                             onClick={() => { onSelect(parseFloat(r.lat), parseFloat(r.lon), r.display_name); setQuery(r.display_name); setOpen(false); }}
//                             className="block w-full text-left px-3 py-1.5 text-xs text-foreground hover:bg-primary/10 border-b border-border last:border-0"
//                         >
//                             {r.display_name}
//                         </button>
//                     ))}
//                 </div>
//             )}
//         </div>
//     );
// }




// first version fo google maps

// import { useEffect, useRef } from "react";
// import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";



// /**
//  * Pans (and zooms in on) the map whenever `target` changes.
//  * Same contract as the old Leaflet version: pass a [lat, lng] pair
//  * (or null to do nothing) and the map currently in context will fly there.
//  */
// export function FlyToLocation({ target }: { target: [number, number] | null }) {
//     const map = useMap();

//     useEffect(() => {
//         if (!map || !target) return;
//         map.panTo({ lat: target[0], lng: target[1] });
//         map.setZoom(16);
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [map, target?.[0], target?.[1]]);

//     return null;
// }

// /**
//  * A small floating search box, meant to sit inside a `relative`-positioned
//  * wrapper around a <Map>. Uses Google Places Autocomplete. On a place pick,
//  * calls onSelect(lat, lng) — same contract as before.
//  */
// export function MapSearchBox({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
//     const placesLib = useMapsLibrary("places");
//     const inputRef = useRef<HTMLInputElement>(null);


//     useEffect(() => {
//         if (!placesLib || !inputRef.current) return;

//         // const el = new placesLib.PlaceAutocompleteElement();
//         // inputRef.current.replaceWith(el);

//         const el = new placesLib.PlaceAutocompleteElement();
//         el.style.colorScheme = "light";
//         el.style.width = "100%";
//         inputRef.current.replaceWith(el);

//         const listener = el.addEventListener("gmp-select", async (e: any) => {
//             const place = e.placePrediction.toPlace();
//             await place.fetchFields({ fields: ["location"] });
//             const loc = place.location;
//             if (loc) onSelect(loc.lat(), loc.lng());
//         });

//         return () => el.removeEventListener("gmp-select", listener as any);
//     }, [placesLib, onSelect]);

//     return (
//         <div className="absolute top-2 left-2 z-[500] w-[calc(100%-1rem)] max-w-xs">
//             <input
//                 ref={inputRef}
//                 type="text"
//                 placeholder="Search a place..."
//                 onKeyDown={(e) => {
//                     if (e.key === "Enter") e.preventDefault();
//                 }}
//                 className="w-full text-sm px-3 py-1.5 rounded-lg border border-border bg-surface shadow focus:outline-none focus:ring-2 focus:ring-primary"
//             />
//         </div>
//     );
// }


//  second version of the google maps


import { useEffect, useRef, useState } from "react";
import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import useDebounce from "../../../hooks/useDebounce";



export function FlyToLocation({ target }: { target: [number, number] | null }) {
    const map = useMap();

    useEffect(() => {
        if (!map || !target) return;
        map.panTo({ lat: target[0], lng: target[1] });
        map.setZoom(16);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, target?.[0], target?.[1]]);

    return null;
}

export function MapSearchBox({ onSelect, biasCenter, }: { onSelect: (lat: number, lng: number) => void, biasCenter: google.maps.LatLngLiteral;}) {
    const placesLib = useMapsLibrary("places");
    const [inputValue, setInputValue] = useState("");
    const debouncedValue = useDebounce(inputValue, 700);
    const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
    const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

    useEffect(() => {
        if (!placesLib) return;
        if (!sessionTokenRef.current) {
            sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        if (!debouncedValue.trim()) {
            setSuggestions([]);
            return;
        }

        let cancelled = false;
        // placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        //     input: debouncedValue,
        //     sessionToken: sessionTokenRef.current,

        placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: debouncedValue,
            sessionToken: sessionTokenRef.current,
            locationBias: {
                center: biasCenter,
                radius: 50000,
            },
            region: "in",
            includedRegionCodes: ["in"],
        }).then(({ suggestions }) => {
            if (!cancelled) setSuggestions(suggestions);
        });

        return () => {
            cancelled = true;
        };
    }, [debouncedValue, placesLib]);

    const handlePick = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
        const place = suggestion.placePrediction!.toPlace();
        await place.fetchFields({ fields: ["location"] });
        const loc = place.location;
        if (loc) onSelect(loc.lat(), loc.lng());
        setInputValue("");
        setSuggestions([]);
        sessionTokenRef.current = null; // session ends on selection
    };

    return (
        <div className="absolute top-2 left-2 z-[500] w-[calc(100%-1rem)] max-w-xs">
            <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search a place..."
                onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                }}
                className="w-full text-sm px-3 py-1.5 rounded-lg border border-border bg-white text-slate-900 shadow focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {suggestions.length > 0 && (
                <ul className="mt-1 bg-white rounded-lg shadow border border-border max-h-60 overflow-y-auto">
                    {suggestions.map((s, i) => (
                        <li
                            key={i}
                            onClick={() => handlePick(s)}
                            className="px-3 py-2 text-sm text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                            {s.placePrediction?.text.text}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}