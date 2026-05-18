import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Search, MapPin, Clock, ChevronLeft, Coffee, List, Loader2, Star, Sparkles } from "lucide-react";
import { cafes, provinces, getCafesByProvince, searchCafes, type Cafe } from "@/data/cafes";
import { initGooglePlaces, searchPlaces } from "@/lib/google-places";
import { ChatAssistant } from "@/components/ChatAssistant";
import { analyzeSearchQuery, summarizeCafe } from "@/lib/llm";
import cafe1 from "@/assets/cafe-1.jpg";
import cafe2 from "@/assets/cafe-2.jpg";
import cafe3 from "@/assets/cafe-3.jpg";

type Mode = "search" | "province";

const Index = () => {
  // ==========================================
  // 1. STATE & VARIABLES (กำหนดสถานะต่างๆ ของหน้าเว็บ)
  // ==========================================
  const [mode, setMode] = useState<Mode>("province");             // โหมดปัจจุบัน: 'search' (ค้นหาชื่อร้าน) หรือ 'province' (ค้นหารายจังหวัด)
  const [searchQuery, setSearchQuery] = useState("");             // คำค้นหาในโหมด search
  const [provinceSearchQuery, setProvinceSearchQuery] = useState(""); // คำค้นหาชื่อร้านภายในจังหวัดที่เลือก
  const [provinceListSearch, setProvinceListSearch] = useState("");   // คำค้นหากรองรายชื่อจังหวัดตอนเลือกจังหวัด
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null); // จังหวัดที่ผู้ใช้กำลังเลือกดู
  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null); // คาเฟ่ที่ผู้ใช้คลิกดูรายละเอียด (ล็อกไว้)
  const [hoveredCafe, setHoveredCafe] = useState<Cafe | null>(null);   // คาเฟ่ที่ผู้ใช้เอาเมาส์ชี้ผ่าน (แสดงชั่วคราวทางฝั่งขวา)
  const [page, setPage] = useState(1);                            // หน้าปัจจุบันสำหรับการแบ่งหน้า (Pagination)
  const perPage = 5;                                              // จำนวนร้านคาเฟ่ต่อ 1 หน้า

  const [googleCafes, setGoogleCafes] = useState<Cafe[]>([]);     // ข้อมูลร้านค้าชั่วคราวที่ดึงมาจาก Google Places API
  const [isSearching, setIsSearching] = useState(false);          // สถานะกำลังโหลดข้อมูลจาก API

  const [showArrows, setShowArrows] = useState(false);
  const arrowTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isHoveringArrowRef = useRef(false);

  const handleMouseMove = useCallback(() => {
    setShowArrows(true);
    if (arrowTimeoutRef.current) clearTimeout(arrowTimeoutRef.current);
    arrowTimeoutRef.current = setTimeout(() => {
      if (!isHoveringArrowRef.current) {
        setShowArrows(false);
      }
    }, 1000);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setShowArrows(false);
    if (arrowTimeoutRef.current) clearTimeout(arrowTimeoutRef.current);
  }, []);

  // ==========================================
  // 2. EFFECT HOOKS (ทำงานเมื่อพิมพ์ค้นหาหรือเปลี่ยนโหมด)
  // ==========================================

  // เริ่มต้นเตรียมระบบ Google Places API เมื่อเปิดหน้านี้ครั้งแรก
  useEffect(() => {
    initGooglePlaces().catch(console.error);
  }, []);

  // ระบบค้นหา Google API อัตโนมัติเวลาผู้ใช้พิมพ์ (Debounced Search)
  // หน่วงเวลา 500ms ป้องกันการยิง API ถี่เกินไประหว่างพิมพ์
  useEffect(() => {
    let finalQuery = "";

    if (mode === "search" && searchQuery.trim()) {
      finalQuery = `${searchQuery} คาเฟ่`;
    } else if (mode === "province" && selectedProvince) {
      if (provinceSearchQuery.trim()) {
        finalQuery = `${provinceSearchQuery} คาเฟ่ ${selectedProvince}`;
      } else {
        finalQuery = `คาเฟ่ ${selectedProvince}`;
      }
    }

    if (!finalQuery) {
      setGoogleCafes([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        let optimizedQuery = finalQuery;
        // ถ้าเป็นการค้นหาชื่อคาเฟ่ เราจะให้ AI ช่วยวิเคราะห์และปรับคำค้นหาก่อน
        if (mode === "search" && searchQuery.trim()) {
           optimizedQuery = await analyzeSearchQuery(finalQuery);
           console.log("Smart Search Optimized Query:", optimizedQuery);
        }

        const results = await searchPlaces(optimizedQuery);

        // เรียงลำดับตามคะแนนดาวจากมากไปน้อย
        results.sort((a, b) => (b.rating || 0) - (a.rating || 0));

        const mappedCafes: Cafe[] = results.map((r, i) => {
          const address = r.address || "";
          let provinceName = mode === "province" ? selectedProvince || "" : "";

          if (!provinceName && address) {
            // พยายามสกัดจังหวัดจากที่อยู่ (มักเจอหน้ารหัสไปรษณีย์ 5 หลัก)
            const match = address.match(/([ก-ฮะ-๙a-zA-Z\s]+)\s+\d{5}/);
            if (match) {
              const p = match[1].trim().split(" ");
              provinceName = p[p.length - 1]; // เอาคำสุดท้ายก่อนรหัส
            } else {
              const parts = address.split(" ").filter(p => p && p !== "ประเทศไทย" && p !== "Thailand");
              provinceName = parts.pop() || "ไม่ระบุ";
            }
          }

          return {
            id: r.id || `google-${i}`,
            name: r.name,
            province: provinceName,
            image: r.photoUrl || "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80",
            description: "ค้นพบสถานที่นี้ผ่าน Google Maps API",
            tags: ["Google API", "Cafe"],
            hours: r.hours || "ไม่มีระบุเวลาทำการ",
            closedDays: r.closedDays,
            allHours: r.allHours,
            images: r.images,
            mapsUrl: r.mapsUrl,
            address: address || "ไม่ระบุที่อยู่",
            rating: r.rating,
            userRatingCount: r.userRatingCount
          };
        });
        setGoogleCafes(mappedCafes);
      } catch (error: any) {
        console.error("Failed to fetch Google Places:", error);
        // Show error message as a dummy cafe so we can debug it on screen
        setGoogleCafes([{
          id: 'err-debug',
          name: "Error: " + (error.message || String(error)),
          province: selectedProvince,
          description: "",
          image: "",
          tags: ["Error"],
          address: "",
          hours: ""
        }]);
      } finally {
        setIsSearching(false);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timer);
  }, [searchQuery, mode, selectedProvince, provinceSearchQuery]);

  // ฟังก์ชันกำจัดช่องว่าง, วรรณยุกต์, สระลอย เพื่อให้ค้นหาตรงกันง่ายขึ้น
  const normalize = (text: string) =>
    text.toLowerCase().replace(/[\sๆ์่้๊๋็ิีึืุู]/g, '');

  // ตรวจว่าข้อความมีตัวอักษรไทยหรือไม่
  const hasThai = (text: string) => /[ก-ฮ]/.test(text);

  // ==========================================
  // 3. CORE LOGIC (ระบบกรองและจัดเรียงรายชื่อร้าน)
  // ==========================================
  // คำนวณรายชื่อร้านทั้งหมดที่จะต้องนำมาแสดง (รวมข้อมูลไฟล์เรากับข้อมูล Google API)
  const displayedCafes = useMemo(() => {
    let localMatches: Cafe[] = [];

    if (mode === "search" && searchQuery.trim()) {
      localMatches = searchCafes(searchQuery);
      const combined = [...localMatches, ...googleCafes];

      // กรองตัวซ้ำเผื่อ Google กับ Local เจอร้านเดียวกัน
      const uniqueCafes = Array.from(new Map(combined.map(c => [c.id, c])).values());

      // จัดเรียงผลลัพธ์ตามการพิมพ์ตรงชื่อ
      uniqueCafes.sort((a, b) => {
        const q = normalize(searchQuery);
        const aName = normalize(a.name);
        const bName = normalize(b.name);

        // 1. ถ้าชื่อเป๊ะๆ ให้ขึ้นก่อน
        if (aName === q && bName !== q) return -1;
        if (aName !== q && bName === q) return 1;

        // 2. ถ้าชื่อเริ่มต้นด้วยคำที่พิมพ์ ค่อยรองลงมา
        if (aName.startsWith(q) && !bName.startsWith(q)) return -1;
        if (!aName.startsWith(q) && bName.startsWith(q)) return 1;

        // 3. ถ้าชื่อมีคำนี้ผสมอยู่ (Includes)
        if (aName.includes(q) && !bName.includes(q)) return -1;
        if (!aName.includes(q) && bName.includes(q)) return 1;

        // 4. ร้านชื่อภาษาเดียวกับคำค้นหาขึ้นก่อน (ค้นไทย → ร้านไทยก่อน)
        const queryIsThai = hasThai(searchQuery);
        const aIsThai = hasThai(a.name);
        const bIsThai = hasThai(b.name);
        if (queryIsThai && aIsThai && !bIsThai) return -1;
        if (queryIsThai && !aIsThai && bIsThai) return 1;
        if (!queryIsThai && !aIsThai && bIsThai) return -1;
        if (!queryIsThai && aIsThai && !bIsThai) return 1;

        // 5. ถ้าไม่มีอะไรตรงชื่อมาก ให้เรียงตามรีวิวแทน
        return (b.rating || 0) - (a.rating || 0);
      });

      return uniqueCafes;
    }

    if (mode === "province" && selectedProvince) {
      localMatches = getCafesByProvince(selectedProvince).filter(c => {
        if (!provinceSearchQuery) return true;
        const q = normalize(provinceSearchQuery);
        return normalize(c.name).includes(q) || c.tags.some(t => normalize(t).includes(q));
      });

      const combined = [...localMatches, ...googleCafes];
      const uniqueCafes = Array.from(new Map(combined.map(c => [c.id, c])).values());

      uniqueCafes.sort((a, b) => {
        if (provinceSearchQuery) {
          const q = normalize(provinceSearchQuery);
          const aName = normalize(a.name);
          const bName = normalize(b.name);

          if (aName === q && bName !== q) return -1;
          if (aName !== q && bName === q) return 1;
          if (aName.startsWith(q) && !bName.startsWith(q)) return -1;
          if (!aName.startsWith(q) && bName.startsWith(q)) return 1;

          // 3. ถ้าชื่อมีคำนี้ผสมอยู่ (Includes) ให้ขึ้นก่อนตัวที่ไม่เกี่ยวแล้วสุ่มโผล่มา
          if (aName.includes(q) && !bName.includes(q)) return -1;
          if (!aName.includes(q) && bName.includes(q)) return 1;

          // 4. ร้านชื่อภาษาเดียวกับคำค้นหาขึ้นก่อน
          const queryIsThai = hasThai(provinceSearchQuery);
          const aIsThai = hasThai(a.name);
          const bIsThai = hasThai(b.name);
          if (queryIsThai && aIsThai && !bIsThai) return -1;
          if (queryIsThai && !aIsThai && bIsThai) return 1;
          if (!queryIsThai && !aIsThai && bIsThai) return -1;
          if (!queryIsThai && aIsThai && !bIsThai) return 1;
        }
        return (b.rating || 0) - (a.rating || 0);
      });

      return uniqueCafes;
    }

    return [];
  }, [mode, searchQuery, selectedProvince, provinceSearchQuery, googleCafes]);

  const totalPages = Math.ceil(displayedCafes.length / perPage);
  const pagedCafes = displayedCafes.slice((page - 1) * perPage, page * perPage);

  // รวมข้อมูลเพื่อส่งไปแสดงโซนรูปภาพใหญ่ด้านขวา (ถ้าเลือกคือล็อกไว้, ถ้าไม่เลือกก็เอาตัวที่โฮเวอร์อยู่)
  const showcaseCafe = selectedCafe || hoveredCafe;

  // ==========================================
  // 4. EVENT HANDLERS (รวมฟังก์ชันเมื่อเกิดการคลิกปุ่มต่างๆ)
  // ==========================================
  const handleSelectProvince = (p: string) => {
    setSelectedProvince(p);
    setSelectedCafe(null);
    setProvinceSearchQuery("");
    setProvinceListSearch("");
    setPage(1);
  };

  const handleBack = () => {
    if (selectedCafe) {
      setSelectedCafe(null);
    } else {
      setSelectedProvince(null);
      setProvinceSearchQuery("");
      setPage(1);
    }
  };

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    setSelectedCafe(null);
    setPage(1);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setSearchQuery("");
    setProvinceSearchQuery("");
    setSelectedProvince(null);
    setSelectedCafe(null);
    setPage(1);
  };

  const provincesWithCount = useMemo(() => {
    // จังหวัดที่อาจจะมีคาเฟ่น้อยกว่า 20 ร้านในความเป็นจริง (สมมติเพื่อความสมจริง)
    const smallProvinces = [
      "บึงกาฬ", "ยโสธร", "อำนาจเจริญ", "หนองบัวลำภู", "ชัยนาท", "อุทัยธานี",
      "อ่างทอง", "สิงห์บุรี", "สมุทรสงคราม", "ตราด", "ระนอง", "มุกดาหาร", "สระแก้ว", "พิจิตร"
    ];

    return provinces.map((p) => {
      let simulatedCount = 25; // ค่าเริ่มต้นให้เป็น 20+ สำหรับจังหวัดส่วนใหญ่

      if (smallProvinces.includes(p)) {
        // สร้างตัวเลขจำลองแบบคงที่ 8 ถึง 19 สำหรับจังหวัดเล็ก
        simulatedCount = 8 + (p.length % 12);
      }

      // ตรวจสอบว่าในระบบปกติต้องมีไม่น้อยกว่าข้อมูล local
      const localCount = getCafesByProvince(p).length;
      const finalCount = Math.max(simulatedCount, localCount);

      return {
        name: p,
        count: finalCount,
      };
    });
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Panel */}
      <div className="w-full md:w-[40%] lg:w-[38%] border-r border-border flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-8 pb-4 flex-shrink-0">
          <div className="flex items-center gap-2 mb-6">
            <Coffee className="w-5 h-5 text-primary" />
            <h1 className="font-heading text-xl font-semibold text-foreground tracking-tight">
              Café Hunter
            </h1>
          </div>

          {/* Mode Tabs */}
          <div className="flex rounded-lg bg-secondary p-1 mb-4">
            <button
              onClick={() => switchMode("province")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-body transition-smooth ${mode === "province"
                ? "bg-background text-foreground shadow-sm font-medium"
                : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <List className="w-4 h-4" />
              เลือกจังหวัด
            </button>
            <button
              onClick={() => switchMode("search")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-body transition-smooth ${mode === "search"
                ? "bg-background text-foreground shadow-sm font-medium"
                : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <Search className="w-4 h-4" />
              ค้นหาชื่อคาเฟ่
            </button>
          </div>

          {/* Search input - only in search mode */}
          {mode === "search" && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="พิมพ์ชื่อคาเฟ่... (ค้นหาทุกจังหวัด)"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-secondary rounded-lg text-sm font-body text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-smooth"
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Back button */}
          {(selectedProvince || selectedCafe) && (
            <button
              onClick={handleBack}
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-smooth mb-4 font-body"
            >
              <ChevronLeft className="w-4 h-4" />
              {selectedCafe ? "ปิดรายละเอียดร้าน" : "กลับไปเลือกจังหวัด"}
            </button>
          )}

          {/* Province list - province mode, no province selected */}
          {mode === "province" && !selectedProvince && (
            <div className="animate-fade-in">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-4 font-body">
                เลือกจังหวัดเพื่อดูคาเฟ่ในพื้นที่
              </p>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="พิมพ์ชื่อจังหวัด (เช่น กรุงเทพ, เชียงใหม่)..."
                  value={provinceListSearch}
                  onChange={(e) => setProvinceListSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-secondary rounded-lg text-sm font-body text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-smooth"
                />
              </div>
              <div className="space-y-1">
                {provincesWithCount
                  .filter((p) => {
                    const query = provinceListSearch.trim();
                    if (!query) return true;
                    const normName = normalize(p.name);
                    const normQuery = normalize(query);
                    if (!normQuery) return true;
                    // 1. ตรงเป๊ะ (substring)
                    if (normName.includes(normQuery)) return true;
                    // 2. พิมพ์สลับ — ตัวอักษรทุกตัวมีอยู่ในชื่อจังหวัด
                    const nameChars1 = [...normName];
                    const allMatch = [...normQuery].every(ch => {
                      const idx = nameChars1.indexOf(ch);
                      if (idx === -1) return false;
                      nameChars1.splice(idx, 1);
                      return true;
                    });
                    if (allMatch) return true;
                    // 3. พิมพ์ผิดบางตัว — ถ้าตรง 60% ขึ้นไปก็ยังแสดง
                    if (normQuery.length >= 2) {
                      const nameChars2 = [...normName];
                      let matchCount = 0;
                      for (const ch of normQuery) {
                        const idx = nameChars2.indexOf(ch);
                        if (idx !== -1) { matchCount++; nameChars2.splice(idx, 1); }
                      }
                      if (matchCount / normQuery.length >= 0.6) return true;
                    }
                    return false;
                  })
                  .map((p) => (
                    <button
                      key={p.name}
                      onClick={() => handleSelectProvince(p.name)}
                      className="w-full flex items-center justify-between px-4 py-3 rounded-lg hover:bg-secondary text-left transition-smooth group"
                    >
                      <span className="font-heading text-base text-foreground group-hover:text-primary transition-smooth">
                        {p.name}
                      </span>
                      <span className="text-xs text-muted-foreground font-body">
                        {p.count >= 20 ? '20+ ร้าน' : (p.count > 0 ? `${p.count} ร้าน` : "—")}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {/* Search mode empty state */}
          {mode === "search" && !searchQuery.trim() && (
            <div className="animate-fade-in flex flex-col items-center justify-center py-16 text-center">
              <Search className="w-10 h-10 text-muted-foreground/40 mb-4" />
              <p className="text-sm text-muted-foreground font-body">
                พิมพ์ชื่อคาเฟ่เพื่อค้นหาจากทุกจังหวัด
              </p>
            </div>
          )}

          {/* Café list */}
          {((mode === "province" && selectedProvince) || (mode === "search" && searchQuery.trim())) && (
            <div className="animate-slide-up">
              {mode === "province" && selectedProvince && (
                <>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1 font-body">
                    คาเฟ่ใน
                  </p>
                  <h2 className="font-heading text-2xl font-semibold text-foreground mb-4">
                    {selectedProvince}
                  </h2>
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder={`ค้นหาในจังหวัด${selectedProvince}...`}
                      value={provinceSearchQuery}
                      onChange={(e) => { setProvinceSearchQuery(e.target.value); setPage(1); }}
                      className="w-full pl-10 pr-4 py-2.5 bg-secondary rounded-lg text-sm font-body text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-smooth"
                    />
                  </div>
                  {isSearching && (
                    <div className="flex items-center gap-2 mb-4">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <p className="text-sm text-muted-foreground font-body">กำลังดึงข้อมูลคาเฟ่ใน {selectedProvince} จาก Google Maps...</p>
                    </div>
                  )}
                </>
              )}
              {mode === "search" && searchQuery && (
                <div className="flex items-center gap-2 mb-4">
                  {isSearching && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                  <p className="text-sm text-muted-foreground font-body">
                    {isSearching ? `กำลังค้นหา "${searchQuery}" จาก Google Maps...` : `ผลการค้นหา "${searchQuery}" จาก Google Maps — ${displayedCafes.length >= 20 ? '20+' : displayedCafes.length} ร้าน`}
                  </p>
                </div>
              )}

              {!isSearching && pagedCafes.length === 0 ? (
                <p className="text-sm text-muted-foreground font-body py-8 text-center">
                  ไม่พบผลการค้นหา
                </p>
              ) : (
                <div className="space-y-1">
                  {pagedCafes.map((cafe) => (
                    <button
                      key={cafe.id}
                      onClick={() => setSelectedCafe(cafe)}
                      onMouseEnter={() => setHoveredCafe(cafe)}
                      onMouseLeave={() => setHoveredCafe(null)}
                      className={`w-full text-left px-4 py-4 rounded-lg transition-smooth group ${selectedCafe?.id === cafe.id
                        ? "bg-primary/10"
                        : "hover:bg-secondary"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-heading text-lg font-medium text-foreground group-hover:text-primary transition-smooth leading-tight">
                          {cafe.name}
                        </h3>
                        {cafe.rating && (
                          <div className="flex items-center gap-1 text-yellow-500 shrink-0">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span className="text-sm font-medium leading-none">{cafe.rating.toFixed(1)}</span>
                            <span className="text-xs text-muted-foreground leading-none">({cafe.userRatingCount})</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <MapPin className="w-3 h-3 text-muted-foreground" />

                        <span className="text-xs text-muted-foreground font-body">
                          {cafe.province}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {cafe.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-body"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-8 h-8 rounded-full text-sm font-body transition-smooth ${page === p
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary"
                        }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Café detail in left panel (mobile) */}
          {selectedCafe && (
            <div className="animate-slide-up md:hidden pb-10">
              {(selectedCafe.images && selectedCafe.images.length > 0) ? (
                <div className="relative mb-6">
                  <div id={`mobile-gallery-${selectedCafe.id}`} className="w-full flex overflow-x-auto snap-x snap-mandatory gap-2 [&::-webkit-scrollbar]:hidden scroll-smooth" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {selectedCafe.images.map((img, idx) => (
                      <div key={idx} className="w-full shrink-0 snap-start aspect-[4/3] rounded-xl overflow-hidden relative shadow-sm">
                        <img
                          src={img}
                          alt={`${selectedCafe.name} - ${idx + 1}`}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                  {selectedCafe.images.length > 1 && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); document.getElementById(`mobile-gallery-${selectedCafe.id}`)?.scrollBy({ left: -300, behavior: 'smooth' }) }}
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/60 hover:bg-background/90 backdrop-blur-md flex items-center justify-center text-foreground transition-smooth z-10 shadow-sm opacity-80 hover:opacity-100"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); document.getElementById(`mobile-gallery-${selectedCafe.id}`)?.scrollBy({ left: 300, behavior: 'smooth' }) }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/60 hover:bg-background/90 backdrop-blur-md flex items-center justify-center text-foreground transition-smooth z-10 shadow-sm opacity-80 hover:opacity-100"
                      >
                        <ChevronLeft className="w-5 h-5 rotate-180" />
                      </button>
                    </>
                  )}
                </div>
              ) : selectedCafe.image ? (
                <div className="w-full aspect-[4/3] rounded-xl overflow-hidden mb-6 relative shadow-sm">
                  <img
                    src={selectedCafe.image}
                    alt={selectedCafe.name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              ) : null}
              <CafeDetail cafe={selectedCafe} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex-shrink-0">
          <p className="text-[11px] text-muted-foreground font-body">
            © 2026 Café Hunter — ค้นหาคาเฟ่ในบรรยากาศที่คุณชอบ
          </p>
        </div>
      </div>

      {/* Right Panel - Showcase */}
      <div className="hidden md:flex md:w-[60%] lg:w-[62%] relative overflow-hidden bg-secondary">
        {showcaseCafe ? (
          <div
            className="absolute inset-0 animate-fade-in"
            key={showcaseCafe.id}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onMouseEnter={handleMouseMove}
          >
            <div id={`gallery-${showcaseCafe.id}`} className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory scroll-smooth [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {(showcaseCafe.images && showcaseCafe.images.length > 0 ? showcaseCafe.images : [showcaseCafe.image]).filter(Boolean).map((img, idx) => (
                <div key={idx} className="w-full h-full shrink-0 snap-start relative">
                  <img
                    src={img}
                    alt={`${showcaseCafe.name} - ${idx + 1}`}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
            {showcaseCafe.images && showcaseCafe.images.length > 1 && (
              <>
                <button
                  onMouseEnter={() => { isHoveringArrowRef.current = true; setShowArrows(true); }}
                  onMouseLeave={() => { isHoveringArrowRef.current = false; handleMouseMove(); }}
                  onClick={(e) => { e.stopPropagation(); document.getElementById(`gallery-${showcaseCafe.id}`)?.scrollBy({ left: -600, behavior: 'smooth' }) }}
                  className={`absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-background/50 hover:bg-background/80 backdrop-blur-md flex items-center justify-center text-foreground transition-all duration-300 z-10 shadow-md ${showArrows ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-[-10px]'}`}
                >
                  <ChevronLeft className="w-7 h-7" />
                </button>
                <button
                  onMouseEnter={() => { isHoveringArrowRef.current = true; setShowArrows(true); }}
                  onMouseLeave={() => { isHoveringArrowRef.current = false; handleMouseMove(); }}
                  onClick={(e) => { e.stopPropagation(); document.getElementById(`gallery-${showcaseCafe.id}`)?.scrollBy({ left: 600, behavior: 'smooth' }) }}
                  className={`absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-background/50 hover:bg-background/80 backdrop-blur-md flex items-center justify-center text-foreground transition-all duration-300 z-10 shadow-md ${showArrows ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-[10px]'}`}
                >
                  <ChevronLeft className="w-7 h-7 rotate-180" />
                </button>
              </>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/20 to-transparent pointer-events-none" />
            <div className="absolute bottom-0 left-0 right-0 p-10 pointer-events-none">
              <div className="pointer-events-auto">
                <CafeDetail cafe={showcaseCafe} light />
              </div>
            </div>
          </div>
        ) : (
          <DefaultShowcase onSelectCafe={setSelectedCafe} />
        )}
      </div>
      
      {/* AI Chat Assistant */}
      <ChatAssistant />
    </div>
  );
};

function CafeDetail({ cafe, light }: { cafe: Cafe; light?: boolean }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  // Reset summary when cafe changes
  useEffect(() => {
    setSummary(null);
  }, [cafe.id]);

  const handleSummarize = async () => {
    if (isSummarizing) return;
    setIsSummarizing(true);
    const result = await summarizeCafe(cafe);
    setSummary(result);
    setIsSummarizing(false);
  };

  const textColor = light ? "text-background" : "text-foreground";
  const mutedColor = light ? "text-background/70" : "text-muted-foreground";
  const tagBg = light ? "bg-background/15" : "bg-primary/10";
  const tagText = light ? "text-background" : "text-primary";

  return (
    <div className="animate-slide-up">
      <h2 className={`font-heading text-3xl font-semibold ${textColor} mb-2`}>
        {cafe.name}
      </h2>
      {cafe.rating && (
        <div className="flex items-center gap-1.5 mb-3">
          <Star className="w-4 h-4 text-yellow-500 fill-current" />
          <span className={`text-sm font-medium ${textColor}`}>{cafe.rating.toFixed(1)}</span>
          <span className={`text-sm ${mutedColor}`}>({cafe.userRatingCount} รีวิว)</span>
        </div>
      )}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-1.5">
          <MapPin className={`w-3.5 h-3.5 ${mutedColor}`} />
          <span className={`text-sm font-body ${mutedColor}`}>{cafe.province}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className={`w-3.5 h-3.5 ${mutedColor}`} />
          <span className={`text-sm font-body ${mutedColor}`}>{cafe.hours}</span>
        </div>
        {cafe.closedDays && (
          <div className="flex items-center gap-1.5">
            <span className={`text-sm font-body ${cafe.closedDays.includes("หยุดวัน") ? "text-red-500/80" : "text-green-500/80"}`}>
              • {cafe.closedDays}
            </span>
          </div>
        )}
      </div>

      {cafe.allHours && cafe.allHours.length > 0 && (
        <div className={`mb-4 w-fit py-3 px-4 pr-16 min-w-[250px] rounded-lg backdrop-blur-md ${light ? 'bg-black/5' : 'border bg-secondary/50 border-border/10'}`}>
          <p className={`text-xs font-semibold uppercase tracking-widest ${textColor} mb-2`}>
            เวลาเปิดทำการ
          </p>
          <div className="space-y-1">
            {cafe.allHours.map((h, i) => {
              const colonIndex = h.indexOf(":");
              let dayStr = h;
              let timeStr = "";

              if (colonIndex !== -1) {
                dayStr = h.substring(0, colonIndex).trim();
                timeStr = h.substring(colonIndex + 1).trim();
              }

              return (
                <div key={i} className={`flex gap-4 text-xs font-body ${mutedColor}`}>
                  <span className="w-24 shrink-0">{dayStr}</span>
                  <span>{timeStr}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {cafe.mapsUrl ? (
        <a
          href={cafe.mapsUrl}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1 text-xs font-body mb-4 hover:opacity-80 transition-opacity`}
        >
          <span className={`underline ${light ? 'text-blue-300' : 'text-blue-600'}`}>เปิดพิกัดใน Google Maps</span>
          <span className={`${mutedColor} no-underline ml-1`}>- {cafe.address}</span>
        </a>
      ) : (
        <p className={`text-xs font-body ${mutedColor} mb-4`}>{cafe.address}</p>
      )}

      {cafe.description && cafe.description !== "ค้นพบสถานที่นี้ผ่าน Google Maps API" && (
        <p className={`text-sm font-body ${mutedColor} leading-relaxed mb-4 max-w-lg`}>
          {cafe.description}
        </p>
      )}

      {/* AI Summary Section */}
      <div className="mb-4">
        {!summary ? (
          <button 
            onClick={handleSummarize}
            disabled={isSummarizing}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-smooth ${
              light 
                ? "bg-background/20 hover:bg-background/30 text-background border border-background/30" 
                : "bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20"
            }`}
          >
            {isSummarizing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {isSummarizing ? "กำลังสรุปข้อมูล..." : "✨ สรุปรีวิวด้วย AI"}
          </button>
        ) : (
          <div className={`p-4 rounded-xl backdrop-blur-md ${light ? 'bg-black/20 border border-white/10' : 'bg-primary/5 border border-primary/10'}`}>
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className={`w-4 h-4 ${light ? 'text-yellow-300' : 'text-primary'}`} />
              <span className={`text-xs font-semibold ${textColor}`}>AI Summary</span>
            </div>
            <p className={`text-sm font-body leading-relaxed ${textColor}`}>{summary}</p>
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        {cafe.tags.map((tag) => (
          <span
            key={tag}
            className={`text-xs px-3 py-1 rounded-full ${tagBg} ${tagText} font-body`}
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

function DefaultShowcase({ onSelectCafe }: { onSelectCafe?: (cafe: Cafe) => void }) {
  const [featured, setFeatured] = useState<Cafe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRegional = async () => {
      try {
        const queries = [
          "ร้านกาแฟแนะนำ กรุงเทพมหานคร",
          "ร้านกาแฟแนะนำ เชียงใหม่",
          "ร้านกาแฟแนะนำ ขอนแก่น",
          "ร้านกาแฟแนะนำ ภูเก็ต"
        ];

        const results = await Promise.all(queries.map(q => searchPlaces(q)));

        const mappedCafes: Cafe[] = results.map((places, idx) => {
          if (places && places.length > 0) {
            const r = places[0];
            const provincesList = ["กรุงเทพมหานคร", "เชียงใหม่", "ขอนแก่น", "ภูเก็ต"];
            return {
              id: r.id || `default-google-${idx}`,
              name: r.name,
              province: provincesList[idx],
              image: r.photoUrl || "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80",
              description: "ร้านกาแฟยอดนิยมจาก Google Places",
              tags: ["แนะนำโดย Google", "Cafe"],
              address: r.address || "ไม่ระบุที่อยู่",
              hours: r.hours || "ไม่มีระบุเวลาทำการ",
              rating: r.rating,
              userRatingCount: r.userRatingCount,
              closedDays: r.closedDays,
              allHours: r.allHours,
              images: r.images,
              mapsUrl: r.mapsUrl
            };
          }
          return null;
        }).filter(Boolean) as Cafe[];

        setFeatured(mappedCafes);
      } catch (err) {
        console.error("Failed to fetch default regional cafes", err);
        // Fallback to empty
      } finally {
        setLoading(false);
      }
    };

    fetchRegional();
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full p-10 animate-fade-in">
      <p className="text-xs text-muted-foreground uppercase tracking-[0.3em] mb-3 font-body">
        ค้นหาคาเฟ่ที่ใช่
      </p>
      <h2 className="font-heading text-4xl font-semibold text-foreground text-center mb-2">
        เปิดประตูสู่บรรยากาศใหม่
      </h2>
      <p className="text-sm text-muted-foreground font-body mb-10 text-center max-w-md">
        เลือกจังหวัดหรือค้นหาชื่อคาเฟ่ เพื่อค้นพบร้านที่ตรงกับสไตล์ของคุณ
      </p>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin mb-4" />
          <p className="font-body text-sm">กำลังค้นหาร้านกาแฟเด็ดจาก 4 ภาค...</p>
        </div>
      ) : Array.isArray(featured) && featured.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-4xl">
          {featured.map((cafe) => (
            <div
              key={cafe.id}
              onClick={() => onSelectCafe && onSelectCafe(cafe)}
              className="relative rounded-lg overflow-hidden aspect-[3/4] shadow-soft group cursor-pointer"
            >
              <img
                src={cafe.image}
                alt={cafe.name}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-smooth"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3">
                <p className="font-heading text-sm text-background font-medium line-clamp-1">{cafe.name}</p>
                <p className="text-[11px] text-background/70 font-body">{cafe.province}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default Index;
