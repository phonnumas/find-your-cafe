import { afterEach, describe, expect, it, vi } from "vitest";
import { searchOpenStreetMapCafesByProvince } from "@/lib/openstreetmap";

afterEach(() => vi.unstubAllGlobals());

describe("province café search", () => {
  it("uses an administrative boundary and retries a failed Overpass service", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [
        { osm_type: "way", osm_id: 1, category: "office", type: "government" },
        { osm_type: "relation", osm_id: 92277, category: "boundary", type: "administrative" },
      ] })
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ elements: [
        { type: "node", id: 42, lat: 13.7, lon: 100.5, tags: { name: "ร้านทดสอบ", amenity: "cafe" } },
      ] }) });
    vi.stubGlobal("fetch", fetchMock);

    const places = await searchOpenStreetMapCafesByProvince("กรุงเทพมหานคร");

    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get("state")).toBe("กรุงเทพมหานคร");
    expect(fetchMock.mock.calls[2][1].body.get("data")).toContain("area:3600092277");
    expect(places).toMatchObject([{ name: "ร้านทดสอบ", mapsUrl: "https://www.openstreetmap.org/node/42" }]);
  });

  it("reports a missing boundary instead of searching an unrelated building", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [
      { osm_type: "way", osm_id: 1, category: "office", type: "government" },
    ] });
    vi.stubGlobal("fetch", fetchMock);

    await expect(searchOpenStreetMapCafesByProvince("จังหวัดทดสอบ")).rejects.toThrow("ไม่พบขอบเขตจังหวัด");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
