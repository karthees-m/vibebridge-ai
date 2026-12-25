const MODEL_CANDIDATES = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash"
];

function getCorsHeaders(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = [
        env.ALLOWED_ORIGIN || "https://glochat.live",
        "http://localhost:5173",
        "http://localhost:4173"
    ];
    const allowOrigin = allowed.includes(origin) ? origin : allowed[0];

    return {
        "Access-Control-Allow-Origin": allowOrigin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, x-user-id",
        "Vary": "Origin"
    };
}

function jsonResponse(body, status, corsHeaders) {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            "Content-Type": "application/json",
            ...corsHeaders
        }
    });
}

function buildPrompt(payload) {
    const {
        message = "",
        language = "Auto detect",
        meaningLanguage = "Tanglish",
        replyLanguage = "English",
        relationship = "Friend",
        rewriteInstruction = "",
        history = [],
        settings = {}
    } = payload;

    const {
        mode = "auto",
        personality = "natural",
        length = "short",
        emojis = true
    } = settings;

    const historyBlock = Array.isArray(history) && history.length
        ? `Recent context:\n${history.slice(-3).join("\n")}\n`
        : "";

    return `You are VibeBridge AI, a multilingual messaging assistant.
${historyBlock}
Incoming message: """${message}"""
Source language hint: ${language}
Meaning language: ${meaningLanguage}
Reply language: ${replyLanguage}
Relationship: ${relationship}
Mode: ${mode}
Tone/Personality: ${personality}
Reply length: ${length}
Include emojis: ${emojis ? "yes" : "no"}
${rewriteInstruction ? `Rewrite instruction: ${rewriteInstruction}` : ""}

Return ONLY valid JSON with these exact keys:
{
  "detectedLanguage": "string",
  "detectedMode": "string",
  "tanglishMeaning": "string",
  "englishReply": "string",
  "replyTanglish": "string",
  "replyOptions": ["string", "string"],
  "slangNote": "string"
}`;
}

async function callGemini(model, apiKey, prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.7
            }
        })
    });
}

export default {
    async fetch(request, env) {
        const corsHeaders = getCorsHeaders(request, env);
        const url = new URL(request.url);

        if (request.method === "OPTIONS") {
            return new Response(null, { status: 204, headers: corsHeaders });
        }

        if (url.pathname === "/health" && request.method === "GET") {
            return jsonResponse({ ok: true, service: "vibebridge-worker" }, 200, corsHeaders);
        }

        if (url.pathname === "/api/assist" && request.method === "POST") {
            if (!env.GEMINI_API_KEY) {
                return jsonResponse({ error: "Missing GEMINI_API_KEY secret." }, 500, corsHeaders);
            }

            let payload;
            try {
                payload = await request.json();
            } catch {
                return jsonResponse({ error: "Invalid JSON body." }, 400, corsHeaders);
            }

            if (!payload?.message || !String(payload.message).trim()) {
                return jsonResponse({ error: "Message is required." }, 400, corsHeaders);
            }

            const prompt = buildPrompt(payload);
            let lastError = "All models failed.";

            for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
                const model = MODEL_CANDIDATES[i];
                try {
                    const res = await callGemini(model, env.GEMINI_API_KEY, prompt);
                    if (res.status === 503 || res.status === 429) {
                        lastError = `Model ${model} returned ${res.status}`;
                        continue;
                    }

                    const raw = await res.json();
                    if (!res.ok) {
                        lastError = raw?.error?.message || `Model ${model} error`;
                        continue;
                    }

                    const text = raw?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
                    const parsed = JSON.parse(text);
                    const usage = raw?.usageMetadata || {};

                    return jsonResponse(
                        {
                            ...parsed,
                            usedModel: model,
                            switchNotice: i > 0 ? { message: `Switched to ${model} due to high demand.` } : null,
                            lastUsage: {
                                inputTokens: usage.promptTokenCount || 0,
                                outputTokens: usage.candidatesTokenCount || 0
                            }
                        },
                        200,
                        corsHeaders
                    );
                } catch (err) {
                    lastError = err?.message || `Model ${model} failed`;
                }
            }

            return jsonResponse({ error: lastError }, 503, corsHeaders);
        }

        return jsonResponse({ error: "Not found" }, 404, corsHeaders);
    }
};