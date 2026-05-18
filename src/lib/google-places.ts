declare var google: any;
declare global {
    interface Window {
        google: any;
    }
}

export interface PlaceResult {
    id: string;
    name: string;
    address: string;
    location?: {
        lat: number;
        lng: number;
    };
    rating?: number;
    userRatingCount?: number;
    photoUrl?: string;
    hours?: string;
    closedDays?: string;
    allHours?: string[];
    images?: string[];
    mapsUrl?: string;
}

let googleMapsPromise: Promise<void> | null = null;

// ฟังก์ชันสำหรับโหลด Script ของ Google Maps
export const loadGoogleMapsApi = async (): Promise<void> => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
        throw new Error("Google Maps API key is missing. Please add VITE_GOOGLE_MAPS_API_KEY to your .env file");
    }

    if (window.google && window.google.maps) {
        return Promise.resolve();
    }

    if (googleMapsPromise) {
        return googleMapsPromise;
    }

    googleMapsPromise = new Promise((resolve, reject) => {
        const callbackName = `initGoogleMaps_${new Date().getTime()}`;
        (window as any)[callbackName] = () => {
            resolve();
            delete (window as any)[callbackName];
        };

        const script = document.createElement("script");
        // โหลด API แบบใหม่
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&v=weekly&callback=${callbackName}`;
        script.async = true;
        script.defer = true;
        script.onerror = () => {
            googleMapsPromise = null;
            reject(new Error("Failed to load Google Maps script"));
        };
        document.head.appendChild(script);
    });

    return googleMapsPromise;
};

export const initGooglePlaces = async () => {
    await loadGoogleMapsApi();

    if (!window.google || !window.google.maps || !window.google.maps.places) {
        console.error("Google Maps API not loaded");
    }
};

export const searchPlaces = async (query: string): Promise<PlaceResult[]> => {
    await initGooglePlaces(); // Make sure it's initialized

    try {
        // ใช้ API เวอร์ชันใหม่ (Place.searchByText) แทน PlacesService ที่ถูกปิดสำหรับผู้ใช้ใหม่
        const request = {
            textQuery: query,
            fields: ["id", "displayName", "formattedAddress", "location", "rating", "userRatingCount", "photos", "regularOpeningHours", "googleMapsURI"],
            language: "th-TH",
            region: "th", // จำกัดผลลัพธ์เฉพาะในประเทศไทย
        };

        // เรียกใช้ Place Search จาก library
        const { places } = await google.maps.places.Place.searchByText(request);

        if (!places || places.length === 0) {
            return [];
        }

        const mappedResults: PlaceResult[] = places.map((place: any) => ({
            id: place.id || '',
            name: place.displayName || '',
            address: place.formattedAddress || '',
            location: place.location ? {
                lat: typeof place.location.lat === 'function' ? place.location.lat() : place.location.lat,
                lng: typeof place.location.lng === 'function' ? place.location.lng() : place.location.lng
            } : undefined,
            rating: place.rating,
            userRatingCount: place.userRatingCount,
<<<<<<< HEAD
            photoUrl: place.photos && place.photos.length > 0
                ? (typeof place.photos[0].getURI === 'function' ? place.photos[0].getURI({ maxWidth: 1600, maxHeight: 1600 }) : (place.photos[0].getUrl ? place.photos[0].getUrl({ maxWidth: 1600, maxHeight: 1600 }) : undefined))
                : undefined,
            images: place.photos
                ? place.photos.slice(0, 3).map((p: any) => {
                    return typeof p.getURI === 'function' ? p.getURI({ maxWidth: 1600, maxHeight: 1600 })
                        : (p.getUrl ? p.getUrl({ maxWidth: 1600, maxHeight: 1600 }) : undefined);
=======
            photoUrl: place.photos && place.photos.length > 0 
                ? (typeof place.photos[0].getURI === 'function' ? place.photos[0].getURI({ maxWidth: 1600, maxHeight: 1600 }) : (place.photos[0].getUrl ? place.photos[0].getUrl({ maxWidth: 1600, maxHeight: 1600 }) : undefined)) 
                : undefined,
            images: place.photos 
                ? place.photos.slice(0, 3).map((p: any) => {
                    return typeof p.getURI === 'function' ? p.getURI({ maxWidth: 1600, maxHeight: 1600 }) 
                         : (p.getUrl ? p.getUrl({ maxWidth: 1600, maxHeight: 1600 }) : undefined);
>>>>>>> f5d8cc047f33fe8a515f4fb77d22e7efa4f9f4de
                }).filter(Boolean)
                : undefined,
            mapsUrl: place.googleMapsURI || (place.id ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.displayName)}&query_place_id=${place.id}` : undefined),
            hours: (() => {
                if (place.regularOpeningHours?.weekdayDescriptions) {
                    const dayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
                    const desc = place.regularOpeningHours.weekdayDescriptions[dayIndex];
                    return desc ? "วันนี้ " + (desc.split(": ").slice(1).join(": ") || desc) : undefined;
                }
                return undefined;
            })(),
            closedDays: (() => {
                if (place.regularOpeningHours?.weekdayDescriptions) {
                    const closed = place.regularOpeningHours.weekdayDescriptions
                        .filter((desc: string) => desc.toLowerCase().includes("ปิด") || desc.toLowerCase().includes("closed"))
                        .map((desc: string) => desc.split(":")[0].trim());
<<<<<<< HEAD

=======
                    
>>>>>>> f5d8cc047f33fe8a515f4fb77d22e7efa4f9f4de
                    if (closed.length > 0) {
                        return "หยุดวัน: " + closed.join(", ");
                    }
                    return "เปิดทุกวัน";
                }
                return undefined;
            })(),
            allHours: place.regularOpeningHours?.weekdayDescriptions || undefined
        }));

        return mappedResults;
    } catch (error: any) {
        console.error("Place search error:", error);
        if (error.code === 'ZERO_RESULTS') {
            return []; // Return empty if nothing found
        }
        throw error;
    }
};

export const getPlaceAutocomplete = async (input: string) => {
    await initGooglePlaces();

    try {
        const request = {
            input,
            language: "th-TH",
            region: "th", // จำกัดผลลัพธ์เฉพาะในประเทศไทย
        };
        // ใช้ระบบใหม่สำหรับ Autocomplete
        const { suggestions } = await google.maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);

        return suggestions || [];
    } catch (error) {
        console.error("Autocomplete error:", error);
        return [];
    }
};
