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
  rating?: number;
  userRatingCount?: number;
  closedDays?: string;
  allHours?: string[];
  images?: string[];
  mapsUrl?: string;
}
import { customCafes } from "./custom-cafes";

export const cafes: Cafe[] = [
  ...customCafes,
];

export const provinces = [
  "กรุงเทพมหานคร",
  "กระบี่",
  "กาญจนบุรี",
  "กาฬสินธุ์",
  "กำแพงเพชร",
  "ขอนแก่น",
  "จันทบุรี",
  "ฉะเชิงเทรา",
  "ชลบุรี",
  "ชัยนาท",
  "ชัยภูมิ",
  "ชุมพร",
  "เชียงราย",
  "เชียงใหม่",
  "ตรัง",
  "ตราด",
  "ตาก",
  "นครนายก",
  "นครปฐม",
  "นครพนม",
  "นครราชสีมา",
  "นครศรีธรรมราช",
  "นครสวรรค์",
  "นนทบุรี",
  "นราธิวาส",
  "น่าน",
  "บึงกาฬ",
  "บุรีรัมย์",
  "ปทุมธานี",
  "ประจวบคีรีขันธ์",
  "ปราจีนบุรี",
  "ปัตตานี",
  "พระนครศรีอยุธยา",
  "พะเยา",
  "พังงา",
  "พัทลุง",
  "พิจิตร",
  "พิษณุโลก",
  "เพชรบุรี",
  "เพชรบูรณ์",
  "แพร่",
  "ภูเก็ต",
  "มหาสารคาม",
  "มุกดาหาร",
  "แม่ฮ่องสอน",
  "ยโสธร",
  "ยะลา",
  "ร้อยเอ็ด",
  "ระนอง",
  "ระยอง",
  "ราชบุรี",
  "ลพบุรี",
  "ลำปาง",
  "ลำพูน",
  "เลย",
  "ศรีสะเกษ",
  "สกลนคร",
  "สงขลา",
  "สตูล",
  "สมุทรปราการ",
  "สมุทรสงคราม",
  "สมุทรสาคร",
  "สระแก้ว",
  "สระบุรี",
  "สิงห์บุรี",
  "สุโขทัย",
  "สุพรรณบุรี",
  "สุราษฎร์ธานี",
  "สุรินทร์",
  "หนองคาย",
  "หนองบัวลำภู",
  "อ่างทอง",
  "อำนาจเจริญ",
  "อุดรธานี",
  "อุตรดิตถ์",
  "อุทัยธานี",
  "อุบลราชธานี",
];

export function getCafesByProvince(province: string): Cafe[] {
  return cafes.filter((c) => c.province === province);
}

// ตัวช่วยตัดช่องว่าง ไม้ยมก (ๆ) และการันต์ (์) ออก เพื่อให้หาเจอแม้ยะฟอร์แมตผิด
const normalizeText = (text: string) => {
  return text.toLowerCase().replace(/[\sๆ์]/g, '');
};

export function searchCafes(query: string): Cafe[] {
  const q = query.toLowerCase();
  const nQ = normalizeText(query);
  
  return cafes.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      normalizeText(c.name).includes(nQ) ||
      c.province.toLowerCase().includes(q) ||
      c.tags.some((t) => t.toLowerCase().includes(q) || normalizeText(t).includes(nQ))
  );
}
