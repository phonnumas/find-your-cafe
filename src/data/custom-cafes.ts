import { Cafe } from "./cafes";
import cafe1 from "@/assets/cafe-1.jpg";

export const customCafes: Cafe[] = [
  // ตัวอย่างการเพิ่มร้าน:
  /*
  { 
    id: "custom-1", // ต้องไม่ซ้ำกับ id เดิม (ใช้ custom-... ก็ได้)
    name: "ร้านกาแฟชิลล์ๆ", 
    province: "กรุงเทพมหานคร", 
    description: "ร้านกาแฟเปิดใหม่ บรรยากาศดี มีมุมถ่ายรูปเยอะ", 
    image: cafe1, // หรือใส่เป็น URL รูปภาพเช่น "https://images.unsplash.com/photo-..."
    tags: ["เปิดใหม่", "มุมถ่ายรูป", "สเปเชียลตี้"], 
    address: "123 สุขุมวิท กรุงเทพมหานคร", 
    hours: "09:00 - 18:00" 
  },
  */
  {
    id: "custom-1", // ต้องไม่ซ้ำกับ id เดิม (ใช้ custom-... ก็ได้)
    name: "ร้านกาแฟชิลล์ๆ",
    province: "กรุงเทพมหานคร",
    description: "ร้านกาแฟเปิดใหม่ บรรยากาศดี มีมุมถ่ายรูปเยอะ",
    image: cafe1, // หรือใส่เป็น URL รูปภาพเช่น "https://images.unsplash.com/photo-..."
    tags: ["เปิดใหม่", "มุมถ่ายรูป", "สเปเชียลตี้"],
    address: "123 สุขุมวิท กรุงเทพมหานคร",
    hours: "09:00 - 18:00",
    rating: 4.8, // สามารถใส่คะแนนดาวที่ต้องการได้ที่นี่ (0.0 - 5.0)
    userRatingCount: 156 // จำนวนรีวิว
  },
  // เพิ่มร้านคาเฟ่ที่คุณต้องการได้ที่นี่
];
  