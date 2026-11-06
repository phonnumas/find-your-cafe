import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { Groq } from "groq-sdk";

// โหลดตัวแปรจากไฟล์ .env จากโฟลเดอร์หลัก (เฉพาะตอนรันในเครื่อง)
if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: "../.env" });
}

const app = express();
const port = process.env.PORT || 3001;

// ดึง Groq API Key
const groqApiKey = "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";

if (!groqApiKey) {
  console.error("Missing GROQ_API_KEY in .env file");
}

const groq = new Groq({ apiKey: groqApiKey });
const MODEL = "llama-3.1-8b-instant"; // โมเดลล่าสุดของ Groq

// Middleware
app.use(cors());
app.use(express.json());

// เช็คสถานะเซิร์ฟเวอร์
app.get("/api/status", (req, res) => {
  res.json({ status: "ok", message: "Café Hunter API Proxy is running" });
});

// ==========================================
// Use Case 1: AI Chat Assistant
// ==========================================
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // สร้าง system prompt สำหรับให้ AI ทำตัวเป็นผู้ช่วยแนะนำคาเฟ่
    const systemPrompt = `คุณคือ 'Café Hunter Assistant' ผู้ช่วยแนะนำร้านกาแฟและคาเฟ่ในประเทศไทย
คุณมีหน้าที่ตอบคำถามเกี่ยวกับการหาร้านกาแฟ, ให้คำแนะนำสถานที่อ่านหนังสือ, คาเฟ่ถ่ายรูปสวยๆ, หรือข้อมูลเบื้องต้นเกี่ยวกับกาแฟ
ตอบให้สั้น กระชับ เป็นกันเอง สุภาพ มีอีโมจิบ้าง และถ้าเขาถามหาคาเฟ่ในจังหวัดใด ให้แนะนำให้เขาใช้โหมดค้นหาจังหวัดหรือพิมพ์ค้นหาชื่อร้านในแอปได้เลย`;

    // แปลงรูปแบบ history ให้ตรงกับที่ Groq ต้องการ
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

    res.json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({ error: "Failed to process chat request" });
  }
});

// ==========================================
// Use Case 2: Review Summarizer
// ==========================================
app.post("/api/summarize", async (req, res) => {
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

    res.json({ summary });
  } catch (error) {
    console.error("Summarize error:", error);
    res.status(500).json({ error: "Failed to generate summary" });
  }
});

// ==========================================
// Use Case 3: Smart Search
// ==========================================
app.post("/api/smart-search", async (req, res) => {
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
      temperature: 0.3, // ต่ำๆ เพื่อให้ตอบแม่นยำ ไม่เพ้อเจ้อ
      max_tokens: 100,
    });

    const optimizedQuery = completion.choices[0]?.message?.content?.trim() || query;

    res.json({ optimizedQuery });
  } catch (error) {
    console.error("Smart Search error:", error);
    res.status(500).json({ error: "Failed to analyze search query" });
  }
});

if (process.env.NODE_ENV !== "production") {
  app.listen(port, () => {
    console.log(`✅ Backend Proxy is running on http://localhost:${port}`);
  });
}

export default app;
