export interface CafePlace {
  id: string;
  name: string;
  address: string;
  province?: string;
  hours?: string;
  mapsUrl: string;
  tags: string[];
}

interface GeoapifyProperties {
  place_id?: string;
  name?: string;
  formatted?: string;
  address_line1?: string;
  state?: string;
  city?: string;
  lat?: number;
  lon?: number;
  opening_hours?: string;
  result_type?: string;
  country_code?: string;
  categories?: string[];
}

interface GeoapifyFeatureCollection {
  features?: Array<{ properties: GeoapifyProperties }>;
}

const provinceIds = new Map<string, string>();

function apiKey(): string {
  const key = import.meta.env.VITE_GEOAPIFY_API_KEY?.trim();
  if (!key || key === "your_geoapify_api_key") {
    throw new Error("ยังไม่ได้ตั้งค่า Geoapify API Key: ใส่ VITE_GEOAPIFY_API_KEY ในไฟล์ .env แล้วรีสตาร์ตเซิร์ฟเวอร์");
  }
  return key;
}

async function request<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`https://api.geoapify.com${path}`);
  Object.entries({ ...params, apiKey: apiKey() }).forEach(([key, value]) => url.searchParams.set(key, value));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (response.status === 401 || response.status === 403) throw new Error("Geoapify ปฏิเสธ API Key กรุณาตรวจสอบคีย์และข้อจำกัดเว็บไซต์");
    if (response.status === 429) throw new Error("Geoapify ถึงขีดจำกัดการใช้งาน กรุณาลองใหม่ภายหลัง");
    if (!response.ok) throw new Error(`Geoapify ไม่สามารถให้บริการได้ (รหัส ${response.status})`);
    return await response.json() as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("Geoapify ใช้เวลาตอบนานเกินไป กรุณาลองอีกครั้ง");
    if (error instanceof TypeError) throw new Error("เชื่อมต่อ Geoapify ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตและข้อจำกัด API Key");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function findProvinceId(province: string): Promise<string> {
  const cached = provinceIds.get(province);
  if (cached) return cached;
  const data = await request<{ results: GeoapifyProperties[] }>("/v1/geocode/search", {
    text: province,
    type: "locality",
    filter: "countrycode:th",
    lang: "th",
    format: "json",
    limit: "5",
  });
  const result = data.results?.find((item) => item.country_code === "th" && item.place_id);
  if (!result?.place_id) throw new Error(`ไม่พบขอบเขตจังหวัด${province} กรุณาลองค้นหาด้วยชื่อร้าน`);
  const boundaries = await request<GeoapifyFeatureCollection>("/v1/boundaries/part-of", {
    id: result.place_id,
    lang: "th",
  });
  const boundary = boundaries.features?.find(({ properties }) =>
    properties.country_code === "th" &&
    properties.name?.replace(/^จังหวัด/, "").trim() === province &&
    properties.categories?.includes("administrative.country_part_level") &&
    properties.place_id,
  );
  // Geoapify returns Bangkok itself as a city-level boundary; its containing
  // boundaries include Thailand but not a separate province.
  const id = boundary?.properties.place_id ||
    (province === "กรุงเทพมหานคร" && result.city === province ? result.place_id : undefined);
  if (!id) throw new Error(`ไม่พบขอบเขตจังหวัด${province} กรุณาลองค้นหาด้วยชื่อร้าน`);
  provinceIds.set(province, id);
  return id;
}

export async function searchCafesWithGeoapify(name = "", province?: string): Promise<CafePlace[]> {
  apiKey();
  const filter = province
    ? `place:${await findProvinceId(province)}`
    : "rect:97.3,5.6,105.7,20.5";
  const params: Record<string, string> = {
    categories: "catering.cafe",
    conditions: "named",
    filter,
    lang: "th",
    limit: "40",
  };
  if (name.trim()) params.name = name.trim();
  const data = await request<GeoapifyFeatureCollection>("/v2/places", params);
  if (!Array.isArray(data.features)) throw new Error("Geoapify ส่งข้อมูลในรูปแบบที่ไม่ถูกต้อง กรุณาลองอีกครั้ง");
  return data.features.flatMap(({ properties: p }) => {
    if (!p.name || !p.place_id || p.country_code !== "th" || typeof p.lat !== "number" || typeof p.lon !== "number") return [];
    return [{
      id: p.place_id,
      name: p.name,
      address: p.formatted || p.address_line1 || "ไม่ระบุที่อยู่",
      province: p.state || province || p.city,
      hours: p.opening_hours,
      mapsUrl: `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=18/${p.lat}/${p.lon}`,
      tags: ["คาเฟ่", "Geoapify"],
    }];
  });
}
