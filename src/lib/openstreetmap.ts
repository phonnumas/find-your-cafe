export interface OpenStreetMapPlace {
  id: string;
  name: string;
  address: string;
  province?: string;
  location?: {
    lat: number;
    lng: number;
  };
  hours?: string;
  mapsUrl: string;
  tags: string[];
}

interface NominatimResult {
  place_id: number;
  osm_id: number;
  osm_type: "node" | "way" | "relation";
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  type?: string;
  category?: string;
  boundingbox?: [string, string, string, string];
  address?: Record<string, string>;
  extratags?: Record<string, string>;
  namedetails?: Record<string, string>;
}

interface OverpassElement {
  id: number;
  type: "node" | "way" | "relation";
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
}

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const provinceCache = new Map<string, OpenStreetMapPlace[]>();

const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeout = 12000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const getThaiName = (result: NominatimResult) =>
  result.namedetails?.["name:th"] ||
  result.namedetails?.name ||
  result.name ||
  result.display_name.split(",")[0];

const getProvince = (address?: Record<string, string>) =>
  address?.province ||
  address?.state ||
  address?.city ||
  address?.municipality ||
  address?.county;

const createNominatimUrl = (query: string, limit: number) => {
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    extratags: "1",
    namedetails: "1",
    countrycodes: "th",
    limit: String(limit),
    "accept-language": "th",
  });

  return `${NOMINATIM_URL}?${params.toString()}`;
};

const fetchNominatim = async (query: string, limit = 20): Promise<NominatimResult[]> => {
  const response = await fetchWithTimeout(createNominatimUrl(query, limit), {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("ไม่สามารถเชื่อมต่อบริการค้นหาของ OpenStreetMap ได้");
  }

  return response.json();
};

const mapNominatimResult = (result: NominatimResult): OpenStreetMapPlace => {
  const lat = Number(result.lat);
  const lng = Number(result.lon);
  const openingHours = result.extratags?.opening_hours;

  return {
    id: `osm-${result.osm_type}-${result.osm_id || result.place_id}`,
    name: getThaiName(result),
    address: result.display_name,
    province: getProvince(result.address),
    location: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : undefined,
    hours: openingHours,
    mapsUrl: `https://www.openstreetmap.org/${result.osm_type}/${result.osm_id}`,
    tags: ["OpenStreetMap", result.type === "cafe" ? "คาเฟ่" : "สถานที่"],
  };
};

export const searchOpenStreetMapPlaces = async (
  query: string,
  province?: string,
): Promise<OpenStreetMapPlace[]> => {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return [];

  const locationQuery = [trimmedQuery, province, "ประเทศไทย"]
    .filter(Boolean)
    .join(" ");
  const results = await fetchNominatim(locationQuery);

  return results.map(mapNominatimResult);
};

const buildAddressFromTags = (tags: Record<string, string>, province: string) => {
  const parts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:subdistrict"],
    tags["addr:district"],
    tags["addr:city"],
    tags["addr:province"],
  ].filter(Boolean);

  if (!parts.includes(province)) parts.push(province);
  return parts.join(" ") || province;
};

const mapOverpassElement = (
  element: OverpassElement,
  province: string,
): OpenStreetMapPlace | null => {
  const tags = element.tags || {};
  const name = tags["name:th"] || tags.name || tags["name:en"];
  if (!name) return null;

  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;
  const osmTags = [
    "OpenStreetMap",
    tags.amenity === "cafe" ? "คาเฟ่" : "ร้านกาแฟ",
    tags.cuisine === "coffee_shop" ? "Coffee" : undefined,
    tags.internet_access === "wlan" ? "Wi-Fi" : undefined,
  ].filter(Boolean) as string[];

  return {
    id: `osm-${element.type}-${element.id}`,
    name,
    address: buildAddressFromTags(tags, province),
    province,
    location:
      typeof lat === "number" && typeof lng === "number" ? { lat, lng } : undefined,
    hours: tags.opening_hours,
    mapsUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
    tags: osmTags,
  };
};

export const searchOpenStreetMapCafesByProvince = async (
  province: string,
): Promise<OpenStreetMapPlace[]> => {
  const cached = provinceCache.get(province);
  if (cached) return cached;

  const params = new URLSearchParams({
    state: province,
    countrycodes: "th",
    format: "jsonv2",
    limit: "5",
    "accept-language": "th",
  });
  const areaResponse = await fetchWithTimeout(`${NOMINATIM_URL}?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!areaResponse.ok) throw new Error("ไม่สามารถค้นหาขอบเขตจังหวัดได้ กรุณาลองใหม่อีกครั้ง");
  const areaResults: NominatimResult[] = await areaResponse.json();
  const area = areaResults.find((item) => item.osm_type === "relation" && item.category === "boundary" && item.type === "administrative");

  if (!area) throw new Error(`ไม่พบขอบเขตจังหวัด${province} ใน OpenStreetMap`);

  const locationFilter = `(area:${3600000000 + area.osm_id})`;

  const query = `
    [out:json][timeout:10];
    (
      nwr["amenity"="cafe"]["name"]${locationFilter};
      nwr["shop"="coffee"]["name"]${locationFilter};
    );
    out center 40;
  `;

  for (const url of OVERPASS_URLS) {
    try {
      const response = await fetchWithTimeout(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          Accept: "application/json",
        },
        body: new URLSearchParams({ data: query }),
      }, 12000);
      if (!response.ok) continue;
      const data = (await response.json()) as { elements?: OverpassElement[]; remark?: string };
      if (!Array.isArray(data.elements) || data.remark) continue;
      const places = data.elements
        .map((element) => mapOverpassElement(element, province))
        .filter(Boolean) as OpenStreetMapPlace[];
      const uniquePlaces = Array.from(new Map(places.map((place) => [place.id, place])).values());
      provinceCache.set(province, uniquePlaces);
      return uniquePlaces;
    } catch {
      // ลองเซิร์ฟเวอร์ถัดไปเมื่อหมดเวลาหรือเชื่อมต่อไม่ได้
    }
  }
  throw new Error("บริการค้นหาร้านไม่ตอบสนอง กรุณาลองใหม่อีกครั้ง หรือค้นหาด้วยชื่อร้าน");
};
