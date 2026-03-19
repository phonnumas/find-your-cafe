import { useState, useMemo } from "react";
import { Search, MapPin, Clock, ChevronLeft, Coffee, List } from "lucide-react";
import { cafes, provinces, getCafesByProvince, searchCafes, type Cafe } from "@/data/cafes";
import cafe1 from "@/assets/cafe-1.jpg";
import cafe2 from "@/assets/cafe-2.jpg";
import cafe3 from "@/assets/cafe-3.jpg";

type Mode = "search" | "province";

const Index = () => {
  const [mode, setMode] = useState<Mode>("province");
  const [searchQuery, setSearchQuery] = useState("");
  const [provinceSearchQuery, setProvinceSearchQuery] = useState("");
  const [provinceListSearch, setProvinceListSearch] = useState("");
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null);
  const [hoveredCafe, setHoveredCafe] = useState<Cafe | null>(null);
  const [page, setPage] = useState(1);
  const perPage = 5;

  const displayedCafes = useMemo(() => {
    if (mode === "search" && searchQuery.trim()) return searchCafes(searchQuery);
    if (mode === "province" && selectedProvince) {
      const provinceCafes = getCafesByProvince(selectedProvince);
      if (provinceSearchQuery.trim()) {
        const q = provinceSearchQuery.trim().toLowerCase();
        return provinceCafes.filter(c =>
          c.name.toLowerCase().includes(q) ||
          c.tags.some(t => t.toLowerCase().includes(q))
        );
      }
      return provinceCafes;
    }
    return [];
  }, [mode, searchQuery, selectedProvince, provinceSearchQuery]);

  const totalPages = Math.ceil(displayedCafes.length / perPage);
  const pagedCafes = displayedCafes.slice((page - 1) * perPage, page * perPage);

  const showcaseCafe = selectedCafe || hoveredCafe;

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

  const provincesWithCount = provinces.map((p) => ({
    name: p,
    count: getCafesByProvince(p).length,
  }));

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
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-body transition-smooth ${
                mode === "province"
                  ? "bg-background text-foreground shadow-sm font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="w-4 h-4" />
              เลือกจังหวัด
            </button>
            <button
              onClick={() => switchMode("search")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-body transition-smooth ${
                mode === "search"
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
              {selectedCafe ? "กลับไปรายชื่อ" : "กลับไปเลือกจังหวัด"}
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
                  placeholder="ค้นหาจังหวัด..."
                  value={provinceListSearch}
                  onChange={(e) => setProvinceListSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-secondary rounded-lg text-sm font-body text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-smooth"
                />
              </div>
              <div className="space-y-1">
                {provincesWithCount
                  .filter((p) => p.name.includes(provinceListSearch.trim()))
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
                      {p.count > 0 ? `${p.count} ร้าน` : "—"}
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
          {((mode === "province" && selectedProvince) || (mode === "search" && searchQuery.trim())) && !selectedCafe && (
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
                </>
              )}
              {mode === "search" && searchQuery && (
                <p className="text-sm text-muted-foreground mb-4 font-body">
                  ผลการค้นหา "{searchQuery}" จากทุกจังหวัด — {displayedCafes.length} ร้าน
                </p>
              )}

              {pagedCafes.length === 0 ? (
                <p className="text-sm text-muted-foreground font-body py-8 text-center">
                  ไม่พบคาเฟ่
                </p>
              ) : (
                <div className="space-y-1">
                  {pagedCafes.map((cafe) => (
                    <button
                      key={cafe.id}
                      onClick={() => setSelectedCafe(cafe)}
                      onMouseEnter={() => setHoveredCafe(cafe)}
                      onMouseLeave={() => setHoveredCafe(null)}
                      className={`w-full text-left px-4 py-4 rounded-lg transition-smooth group ${
                        selectedCafe?.id === cafe.id
                          ? "bg-primary/10"
                          : "hover:bg-secondary"
                      }`}
                    >
                      <h3 className="font-heading text-lg font-medium text-foreground group-hover:text-primary transition-smooth">
                        {cafe.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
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
                      className={`w-8 h-8 rounded-full text-sm font-body transition-smooth ${
                        page === p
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
            <div className="animate-slide-up md:hidden">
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
          <div className="absolute inset-0 animate-fade-in" key={showcaseCafe.id}>
            <img
              src={showcaseCafe.image}
              alt={showcaseCafe.name}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-10">
              <CafeDetail cafe={showcaseCafe} light />
            </div>
          </div>
        ) : (
          <DefaultShowcase />
        )}
      </div>
    </div>
  );
};

function CafeDetail({ cafe, light }: { cafe: Cafe; light?: boolean }) {
  const textColor = light ? "text-background" : "text-foreground";
  const mutedColor = light ? "text-background/70" : "text-muted-foreground";
  const tagBg = light ? "bg-background/15" : "bg-primary/10";
  const tagText = light ? "text-background" : "text-primary";

  return (
    <div className="animate-slide-up">
      <h2 className={`font-heading text-3xl font-semibold ${textColor} mb-2`}>
        {cafe.name}
      </h2>
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-1.5">
          <MapPin className={`w-3.5 h-3.5 ${mutedColor}`} />
          <span className={`text-sm font-body ${mutedColor}`}>{cafe.province}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className={`w-3.5 h-3.5 ${mutedColor}`} />
          <span className={`text-sm font-body ${mutedColor}`}>{cafe.hours}</span>
        </div>
      </div>
      <p className={`text-sm font-body ${mutedColor} leading-relaxed mb-4 max-w-lg`}>
        {cafe.description}
      </p>
      <p className={`text-xs font-body ${mutedColor} mb-4`}>{cafe.address}</p>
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

function DefaultShowcase() {
  const featured = [cafes[0], cafes[1], cafes[3]];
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
      <div className="grid grid-cols-3 gap-4 w-full max-w-xl">
        {featured.map((cafe) => (
          <div key={cafe.id} className="relative rounded-lg overflow-hidden aspect-[3/4] shadow-soft group">
            <img
              src={cafe.image}
              alt={cafe.name}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-smooth"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3">
              <p className="font-heading text-sm text-background font-medium">{cafe.name}</p>
              <p className="text-[11px] text-background/70 font-body">{cafe.province}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Index;
