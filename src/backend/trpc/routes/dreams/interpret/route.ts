import { z } from "zod";
import { publicProcedure } from "@/backend/trpc/create-context";
import { FIREBASE_CONFIG } from "@/constants/firebase";

const GEMINI_API_KEY = "AIzaSyAdFLbeNg_sFotwwFcRBqlMXfG_ZjORAvE";

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;

async function logError(data: {
  requestId: string;
  userId?: string;
  userName?: string;
  content: string;
  locale: string;
  errorType: string;
  errorMessage: string;
  statusCode?: number;
  rawResponse?: string;
}) {
  try {
    const logUrl = `${FIRESTORE_BASE}/interpretation_logs?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
    const body = {
      fields: {
        requestId: { stringValue: data.requestId },
        userId: data.userId ? { stringValue: data.userId } : undefined,
        userName: data.userName ? { stringValue: data.userName } : undefined,
        contentLength: { integerValue: String(data.content.length) },
        locale: { stringValue: data.locale },
        errorType: { stringValue: data.errorType },
        errorMessage: { stringValue: data.errorMessage },
        statusCode: data.statusCode ? { integerValue: String(data.statusCode) } : undefined,
        rawResponse: data.rawResponse ? { stringValue: data.rawResponse.substring(0, 1000) } : undefined,
        timestamp: { stringValue: new Date().toISOString() },
      },
    };
    const cleanedBody = JSON.parse(JSON.stringify(body));
    await fetch(logUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cleanedBody),
    });
  } catch (err) {
    console.error(`[${data.requestId}] Failed to log error:`, err);
  }
}

const outputSchema = z.object({
  interpretation: z.string(),
  symbols: z.array(z.string()).optional().default([]),
  emotions: z.array(z.string()).optional().default([]),
  themes: z.array(z.string()).optional().default([]),
});

export default publicProcedure
  .input(
    z.object({
      content: z.string().min(20),
      locale: z.enum(["tr", "en"]).optional().default("tr"),
      userName: z.string().optional(),
      userId: z.string().optional(),
    })
  )
  .mutation(async ({ input }) => {
    const requestId = Math.random().toString(36).slice(2);
    const timestamp = new Date().toISOString();
    
    console.log(`[${requestId}] [${timestamp}] Dream interpretation request started`);
    console.log(`[${requestId}] Content length: ${input.content.length}`);
    console.log(`[${requestId}] Locale: ${input.locale}`);
    console.log(`[${requestId}] User: ${input.userName ?? 'Anonymous'}`);

    const locale = input.locale ?? "tr";
    const language = locale === "tr" ? "Turkish" : "English";
    const userName = input.userName ?? (locale === "tr" ? "Kullanıcı" : "User");

    const systemPrompt = `You are a dream interpreter. Respond in ${language}. A user named ${userName} will share a dream. Interpret the dream with empathy and insight, focusing on possible meanings and symbolism. Keep the response clear and no longer than 500 characters.`;

    const userPrompt = `Dream:\n${input.content}`;

    let raw = "";

    try {
      console.log(`[${requestId}] Calling Gemini API...`);
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
      
      const requestBody = {
        contents: [
          {
            parts: [
              {
                text: `${systemPrompt}\n\n${userPrompt}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      };
      
      console.log(`[${requestId}] Request body:`, JSON.stringify(requestBody, null, 2));
      
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      console.log(`[${requestId}] Gemini API response status: ${res.status}`);

      if (!res.ok) {
        const errorText = await res.text();
        console.error(`[${requestId}] Gemini API error:`, res.status, errorText);
        await logError({
          requestId,
          userId: input.userId,
          userName: input.userName,
          content: input.content,
          locale,
          errorType: "GEMINI_API_ERROR",
          errorMessage: `Gemini API returned ${res.status}`,
          statusCode: res.status,
          rawResponse: errorText,
        });
        return {
          success: false,
          interpretation: "",
          symbols: [],
          emotions: [],
          themes: [],
        };
      }

      const data = (await res.json()) as any;
      console.log(`[${requestId}] Gemini API response received:`, JSON.stringify(data, null, 2));
      
      if (!data.candidates || !Array.isArray(data.candidates) || data.candidates.length === 0) {
        console.error(`[${requestId}] No candidates in response`);
        await logError({
          requestId,
          userId: input.userId,
          userName: input.userName,
          content: input.content,
          locale,
          errorType: "NO_CANDIDATES",
          errorMessage: "Gemini API returned no candidates",
          rawResponse: JSON.stringify(data).slice(0, 1000),
        });
        return {
          success: false,
          interpretation: "",
          symbols: [],
          emotions: [],
          themes: [],
        };
      }
      
      const candidate = data.candidates[0];
      if (!candidate.content || !candidate.content.parts || !Array.isArray(candidate.content.parts)) {
        console.error(`[${requestId}] Invalid candidate structure`);
        await logError({
          requestId,
          userId: input.userId,
          userName: input.userName,
          content: input.content,
          locale,
          errorType: "INVALID_STRUCTURE",
          errorMessage: "Invalid candidate structure in response",
          rawResponse: JSON.stringify(data).slice(0, 1000),
        });
        return {
          success: false,
          interpretation: "",
          symbols: [],
          emotions: [],
          themes: [],
        };
      }
      
      const parts: string[] = candidate.content.parts
        .map((p: any) => (typeof p?.text === "string" ? p.text : ""))
        .filter((t: string) => t.length > 0);
      
      raw = parts.join("\n").trim();
      
      console.log(`[${requestId}] Raw response length: ${raw.length}`);
      console.log(`[${requestId}] Raw response text:`, raw.substring(0, 200));
      
      if (!raw || raw.length === 0) {
        const blockReason = data?.promptFeedback?.blockReason ?? data?.candidates?.[0]?.finishReason;
        console.error(`[${requestId}] Empty response from Gemini. blockReason=${String(blockReason ?? "none")}`);
        await logError({
          requestId,
          userId: input.userId,
          userName: input.userName,
          content: input.content,
          locale,
          errorType: "EMPTY_RESPONSE",
          errorMessage: `Empty response from Gemini API. blockReason=${String(blockReason ?? "none")}`,
          rawResponse: JSON.stringify(data).slice(0, 1000),
        });
        return {
          success: false,
          interpretation: "",
          symbols: [],
          emotions: [],
          themes: [],
        };
      }
    } catch (err) {
      console.error(`[${requestId}] Gemini call failed:`, err);
      await logError({
        requestId,
        userId: input.userId,
        userName: input.userName,
        content: input.content,
        locale,
        errorType: "NETWORK_ERROR",
        errorMessage: err instanceof Error ? err.message : String(err),
      });
      return {
        success: false,
        interpretation: "",
        symbols: [],
        emotions: [],
        themes: [],
      };
    }

    try {
      console.log(`[${requestId}] Parsing response...`);
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        try {
          const parsed = outputSchema.parse(JSON.parse(jsonStr));
          console.log(`[${requestId}] Successfully parsed structured response`);
          return {
            success: true,
            ...parsed,
          };
        } catch (inner) {
          console.log(`[${requestId}] Structured parse failed, fall back to plain text`, inner);
        }
      }
      return {
        success: true,
        interpretation: raw,
        symbols: [],
        emotions: [],
        themes: [],
      };
    } catch (e) {
      console.log(`[${requestId}] Parse wrapper error, returning raw text`, e);
      return {
        success: true,
        interpretation: raw,
        symbols: [],
        emotions: [],
        themes: [],
      };
    }
  });