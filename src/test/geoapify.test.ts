import { afterEach, describe, expect, it, vi } from "vitest";
import { searchCafesWithGeoapify } from "@/lib/geoapify";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Geoapify café search", () => {
  it("tells the user when the key is missing", async () => {
    vi.stubEnv("VITE_GEOAPIFY_API_KEY", "");
    await expect(searchCafesWithGeoapify("coffee")).rejects.toThrow("VITE_GEOAPIFY_API_KEY");
  });

  it("finds a province boundary and requests cafés within it", async () => {
    vi.stubEnv("VITE_GEOAPIFY_API_KEY", "test-key");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [
        { place_id: "bangkok-id", result_type: "city", city: "กรุงเทพมหานคร", country_code: "th" },
      ] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [
        { properties: { place_id: "cafe-1", name: "คาเฟ่", state: "กรุงเทพมหานคร", country_code: "th", lat: 13.7, lon: 100.5 } },
      ] }) });
    vi.stubGlobal("fetch", fetchMock);
    const results = await searchCafesWithGeoapify("คาเฟ่", "กรุงเทพมหานคร");
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get("type")).toBe("locality");
    const url = new URL(fetchMock.mock.calls[2][0]);
    expect(url.searchParams.get("filter")).toBe("place:bangkok-id");
    expect(url.searchParams.get("name")).toBe("คาเฟ่");
    expect(results[0]).toMatchObject({ name: "คาเฟ่", province: "กรุงเทพมหานคร" });
  });

  it("uses the containing province rather than the city boundary", async () => {
    vi.stubEnv("VITE_GEOAPIFY_API_KEY", "test-key");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [
        { place_id: "city-id", city: "เทศบาลนครเชียงใหม่", country_code: "th" },
      ] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [
        { properties: { place_id: "province-id", name: "จังหวัดเชียงใหม่", country_code: "th", categories: ["administrative.country_part_level"] } },
      ] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ features: [] }) });
    vi.stubGlobal("fetch", fetchMock);
    await searchCafesWithGeoapify("", "เชียงใหม่");
    expect(new URL(fetchMock.mock.calls[2][0]).searchParams.get("filter")).toBe("place:province-id");
  });

  it("excludes places outside Thailand from a nationwide search", async () => {
    vi.stubEnv("VITE_GEOAPIFY_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [
      { properties: { place_id: "one", name: "ร้านไทย", country_code: "th", lat: 13, lon: 100 } },
      { properties: { place_id: "two", name: "ร้านต่างประเทศ", country_code: "kh", lat: 13, lon: 104 } },
    ] }) }));
    const results = await searchCafesWithGeoapify("coffee");
    expect(results.map((place) => place.name)).toEqual(["ร้านไทย"]);
  });
});
