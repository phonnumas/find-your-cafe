const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:3001/api" : "/api");

export async function askChatAssistant(message: string, history: any[]) {
  try {
    const response = await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, history }),
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const data = await response.json();
    return data.reply;
  } catch (error) {
    console.error("Failed to ask chat assistant:", error);
    return "ขออภัย เกิดข้อผิดพลาดในการเชื่อมต่อกับเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง";
  }
}

export async function summarizeCafe(cafeData: any) {
  try {
    const response = await fetch(`${API_URL}/summarize`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ cafeData }),
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const data = await response.json();
    return data.summary;
  } catch (error) {
    console.error("Failed to summarize cafe:", error);
    return "ไม่สามารถสร้างบทสรุปได้ในขณะนี้";
  }
}

export async function analyzeSearchQuery(query: string) {
  try {
    const response = await fetch(`${API_URL}/smart-search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const data = await response.json();
    return data.optimizedQuery;
  } catch (error) {
    console.error("Failed to analyze search query:", error);
    return query; // คืนค่าเดิมถ้า error
  }
}
