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
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const systemPrompt = `คุณคือ 'Café Hunter Assistant' ผู้ช่วยแนะนำร้านกาแฟและคาเฟ่ในประเทศไทย
คุณมีหน้าที่ตอบคำถามเกี่ยวกับการหาร้านกาแฟ, ให้คำแนะนำสถานที่อ่านหนังสือ, คาเฟ่ถ่ายรูปสวยๆ, หรือข้อมูลเบื้องต้นเกี่ยวกับกาแฟ
ตอบให้สั้น กระชับ เป็นกันเอง สุภาพ มีอีโมจิบ้าง และถ้าเขาถามหาคาเฟ่ในจังหวัดใด ให้แนะนำให้เขาใช้โหมดค้นหาจังหวัดหรือพิมพ์ค้นหาชื่อร้านในแอปได้เลย`;

    const formattedHistory = (history || []).map((msg) => ({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.content,
    }));

    const messages = [
      { role: "system", content: systemPrompt },
      ...formattedHistory,
      { role: "user", content: message },
    ];

    const chatCompletion = await groq.chat.completions.create({
      messages,
      model: MODEL,
      temperature: 0.7,
      max_tokens: 1024,
    });

    const reply = chatCompletion.choices[0]?.message?.content || "ขออภัย ฉันไม่สามารถตอบได้ในขณะนี้";
    res.status(200).json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({ error: "Failed to process chat request" });
  }
}
