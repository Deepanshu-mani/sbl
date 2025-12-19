import { GoogleGenerativeAI } from "@google/generative-ai";

export async function askAI(
  content: string,
  question: string,
): Promise<string> {
  try {
    if (!process.env.GOOGLE_AI_API_KEY) {
      throw new Error("GOOGLE_AI_API_KEY is not set in environment variables");
    }

    console.log("Initializing Google Gemini API...");
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        maxOutputTokens: 2000,
        temperature: 0.5,
      },
    });

    const prompt = `You are a helpful assistant that answers questions based on the provided website content.
    
    Website Content:
    ${content.slice(0, 28000)}  // Truncate to stay within token limits
    
    Question: ${question}
    
    Please provide a concise and accurate answer based on the content above. If the content doesn't contain enough information, respond with "I couldn't find enough information to answer that question."`;

    console.log("Sending request to Gemini API...");
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text().trim();

    console.log("✅ Successfully received AI response");
    return text;
  } catch (error) {
    console.error("❌ AI processing error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Error details:", error);
    throw new Error(`Failed to get AI response: ${errorMessage}`);
  }
}
