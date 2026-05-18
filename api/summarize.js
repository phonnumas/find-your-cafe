import { Groq } from "groq-sdk";

const groqApiKey = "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";
const groq = new Groq({ apiKey: groqApiKey });
const MODEL = "llama-3.1-8b-instant";

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { cafeData } = req.body;
    if (!cafeData) {
      return res.status(400).json({ error: "Cafe data is required" });
    }

    const prompt = `ช่วยเขียนรีวิวสรุปสั้นๆ ให้อ่านง่ายและน่าสนใจ (ประมาณ 2-3 บรรทัด) สำหรับคาเฟ่นี้:
ชื่อร้าน: ${cafeData.name}
พิกัด: ${cafeData.address || cafeData.province}
คะแนน: ${cafeData.rating ? cafeData.rating + " ดาว" : "ไม่มี"}
แท็ก/บรรยากาศ: ${(cafeData.tags || []).join(", ")}
เวลาเปิด: ${cafeData.hours || "ไม่ระบุ"}

เขียนสรุปเป็นภาษาไทย ให้น่าไป เป็นกันเอง และใช้ Bullet points ถ้าจำเป็น:`;

    const completion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: MODEL,
      temperature: 0.5,
      max_tokens: 512,
    });

    const summary = completion.choices[0]?.message?.content || "ไม่สามารถสรุปข้อมูลได้";
    res.status(200).json({ summary });
  } catch (error) {
    console.error("Summarize error:", error);
    res.status(500).json({ error: "Failed to generate summary" });
  }
}
