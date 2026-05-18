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
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ error: "Query is required" });
    }

    const systemPrompt = `คุณคือตัวแปลงประโยคคำถามทั่วไปเป็นคำค้นหาที่แม่นยำ (Search Parameters) สำหรับ Google Places API
ผู้ใช้จะพิมพ์ค้นหาคาเฟ่ด้วยภาษาธรรมชาติ (เช่น "อยากได้ร้านกาแฟนั่งทำงานเงียบๆ ในเชียงใหม่")
หน้าที่ของคุณคือสกัดเอาคำที่สำคัญออกมาเป็นคำค้นหาสั้นๆ ที่เอาไปโยนใส่ Google Maps แล้วจะเจอร้านตามที่ต้องการ (เช่น "คาเฟ่ นั่งทำงาน เงียบ เชียงใหม่")
ตอบกลับมาแค่คำค้นหานั้นๆ อย่างเดียว ห้ามมีคำอธิบายอื่นๆ`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: query },
      ],
      model: MODEL,
      temperature: 0.3,
      max_tokens: 100,
    });

    const optimizedQuery = completion.choices[0]?.message?.content?.trim() || query;
    res.status(200).json({ optimizedQuery });
  } catch (error) {
    console.error("Smart Search error:", error);
    res.status(500).json({ error: "Failed to analyze search query" });
  }
}
