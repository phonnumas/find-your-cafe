import cafe1 from "@/assets/cafe-1.jpg";
import cafe2 from "@/assets/cafe-2.jpg";
import cafe3 from "@/assets/cafe-3.jpg";
import cafe4 from "@/assets/cafe-4.jpg";
import cafe5 from "@/assets/cafe-5.jpg";
import cafe6 from "@/assets/cafe-6.jpg";

export interface Cafe {
  id: string;
  name: string;
  province: string;
  description: string;
  image: string;
  tags: string[];
  address: string;
  hours: string;
}

export const cafes: Cafe[] = [
  {
    id: "1",
    name: "Baan Suan Café",
    province: "เชียงใหม่",
    description: "คาเฟ่กลางสวนเขียวชอุ่ม ล้อมรอบด้วยต้นไม้ใหญ่ บรรยากาศร่มรื่น เหมาะสำหรับนั่งทำงานและพูดคุยกับเพื่อน กาแฟคั่วสดจากไร่บนดอย",
    image: cafe1,
    tags: ["สวน", "กาแฟสด", "นั่งทำงาน"],
    address: "123 ถ.นิมมานเหมินท์ อ.เมือง จ.เชียงใหม่",
    hours: "08:00 - 18:00",
  },
  {
    id: "2",
    name: "Mountain Brew",
    province: "เชียงใหม่",
    description: "คาเฟ่บนดอยที่มองเห็นวิวภูเขาสลับทะเลหมอก กาแฟ Specialty จากเมล็ดท้องถิ่น บรรยากาศสงบ เย็นสบายตลอดทั้งปี",
    image: cafe2,
    tags: ["วิวภูเขา", "Specialty", "ทะเลหมอก"],
    address: "456 หมู่ 7 ต.แม่แรม อ.แม่ริม จ.เชียงใหม่",
    hours: "07:00 - 17:00",
  },
  {
    id: "3",
    name: "Concrete Studio",
    province: "กรุงเทพมหานคร",
    description: "คาเฟ่สไตล์ Industrial ผนังปูนเปลือย เพดานสูง แสงธรรมชาติสาดส่อง เสิร์ฟกาแฟ Single Origin และเบเกอรี่ทำสดใหม่ทุกวัน",
    image: cafe3,
    tags: ["Industrial", "Single Origin", "เบเกอรี่"],
    address: "789 ซ.สุขุมวิท 49 เขตวัฒนา กรุงเทพฯ",
    hours: "09:00 - 21:00",
  },
  {
    id: "4",
    name: "Tide & Toast",
    province: "สุราษฎร์ธานี",
    description: "คาเฟ่ริมทะเลบนเกาะสมุย นั่งชมพระอาทิตย์ตกพร้อมจิบกาแฟ เสียงคลื่นกระทบฝั่งเป็นเพลงประกอบยามเย็น",
    image: cafe4,
    tags: ["ริมทะเล", "พระอาทิตย์ตก", "เกาะสมุย"],
    address: "12 หาดบ่อผุด เกาะสมุย จ.สุราษฎร์ธานี",
    hours: "10:00 - 22:00",
  },
  {
    id: "5",
    name: "บ้านไม้คาเฟ่",
    province: "นครราชสีมา",
    description: "คาเฟ่ในบ้านไม้เก่าแก่ท่ามกลางสวนเขตร้อน บรรยากาศอบอุ่นเหมือนกลับบ้าน ไฟประดับยามค่ำให้ความโรแมนติก",
    image: cafe5,
    tags: ["บ้านไม้", "สวนเขตร้อน", "โรแมนติก"],
    address: "88 หมู่ 3 ต.หมูสี อ.ปากช่อง จ.นครราชสีมา",
    hours: "09:00 - 19:00",
  },
  {
    id: "6",
    name: "นาคาเฟ่",
    province: "เชียงราย",
    description: "คาเฟ่กลางทุ่งนาสีเขียว โครงสร้างไม้ไผ่เปิดโล่ง ลมพัดเย็นสบาย วิวภูเขาไกลสุดสายตา เสิร์ฟกาแฟจากไร่ชาวเขา",
    image: cafe6,
    tags: ["ทุ่งนา", "ไม้ไผ่", "วิวภูเขา"],
    address: "34 หมู่ 5 ต.แม่ลาว อ.เชียงแสน จ.เชียงราย",
    hours: "08:00 - 17:00",
  },
  {
    id: "7",
    name: "Leaf & Bean",
    province: "กรุงเทพมหานคร",
    description: "คาเฟ่ซ่อนตัวในซอยเล็กย่านเจริญกรุง ตกแต่งสไตล์ชิโนโปรตุกีส ผสมผสานความเก่าและใหม่อย่างลงตัว",
    image: cafe1,
    tags: ["ชิโนโปรตุกีส", "ซ่อนตัว", "เจริญกรุง"],
    address: "56 ซ.เจริญกรุง 44 เขตบางรัก กรุงเทพฯ",
    hours: "10:00 - 20:00",
  },
  {
    id: "8",
    name: "Cloud Nine Café",
    province: "เชียงใหม่",
    description: "คาเฟ่ชั้นดาดฟ้าที่มองเห็นวิวเมืองเชียงใหม่และดอยสุเทพ เมนูเครื่องดื่มสร้างสรรค์จากวัตถุดิบท้องถิ่น",
    image: cafe2,
    tags: ["Rooftop", "วิวเมือง", "ดอยสุเทพ"],
    address: "99 ถ.ห้วยแก้ว อ.เมือง จ.เชียงใหม่",
    hours: "08:00 - 20:00",
  },
  {
    id: "9",
    name: "ริมน้ำคาเฟ่",
    province: "กาญจนบุรี",
    description: "คาเฟ่ริมแม่น้ำแควน้อย บรรยากาศธรรมชาติสุดๆ นั่งชมสายน้ำไหลเอื่อยพร้อมจิบเครื่องดื่มเย็น",
    image: cafe5,
    tags: ["ริมน้ำ", "ธรรมชาติ", "แม่น้ำแคว"],
    address: "77 หมู่ 2 ต.ท่ามะขาม อ.เมือง จ.กาญจนบุรี",
    hours: "09:00 - 18:00",
  },
  {
    id: "10",
    name: "Phuket Roasters",
    province: "ภูเก็ต",
    description: "คาเฟ่คั่วกาแฟสดใจกลางเมืองเก่าภูเก็ต อาคารสไตล์ชิโนโปรตุกีสดั้งเดิม เมล็ดกาแฟนำเข้าจากทั่วโลก",
    image: cafe3,
    tags: ["เมืองเก่า", "คั่วสด", "ชิโนโปรตุกีส"],
    address: "23 ถ.ถลาง อ.เมือง จ.ภูเก็ต",
    hours: "08:00 - 19:00",
  },
  {
    id: "11",
    name: "ดอยช้างคาเฟ่",
    province: "เชียงราย",
    description: "คาเฟ่บนดอยช้าง แหล่งปลูกกาแฟชั้นเยี่ยม สัมผัสต้นกาแฟจริงๆ พร้อมชิมกาแฟสดจากไร่",
    image: cafe6,
    tags: ["ดอยช้าง", "ไร่กาแฟ", "Arabica"],
    address: "ดอยช้าง ต.วาวี อ.แม่สรวย จ.เชียงราย",
    hours: "07:00 - 16:00",
  },
  {
    id: "12",
    name: "The Barn Khao Yai",
    province: "นครราชสีมา",
    description: "คาเฟ่สไตล์ยุ้งข้าวท่ามกลางทุ่งหญ้ากว้าง วิวเขาใหญ่เป็นฉากหลัง เมนูอาหารและเครื่องดื่มจากฟาร์มท้องถิ่น",
    image: cafe4,
    tags: ["เขาใหญ่", "ฟาร์ม", "ทุ่งหญ้า"],
    address: "55 หมู่ 6 ต.หมูสี อ.ปากช่อง จ.นครราชสีมา",
    hours: "08:00 - 18:00",
  },
];

export const provinces = [
  "กรุงเทพมหานคร",
  "กาญจนบุรี",
  "ขอนแก่น",
  "เชียงราย",
  "เชียงใหม่",
  "ชลบุรี",
  "นครราชสีมา",
  "ภูเก็ต",
  "ระยอง",
  "สุราษฎร์ธานี",
  "หัวหิน",
  "อุดรธานี",
];

export function getCafesByProvince(province: string): Cafe[] {
  return cafes.filter((c) => c.province === province);
}

export function searchCafes(query: string): Cafe[] {
  const q = query.toLowerCase();
  return cafes.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.province.toLowerCase().includes(q) ||
      c.tags.some((t) => t.toLowerCase().includes(q))
  );
}
