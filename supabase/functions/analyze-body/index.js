
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ======================================================
// CORS
// ======================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "http://localhost:5173",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

// ======================================================
// RESPONSE HELPER
// ======================================================

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders,
  });
}

// ======================================================
// CLEAN GEMINI JSON
// ======================================================

function cleanGeminiJson(text) {
  let cleaned = text.trim();

  if (cleaned.startsWith("```json")) {
    cleaned = cleaned
      .replace(/^```json/, "")
      .replace(/```$/, "")
      .trim();
  }

  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```/, "")
      .replace(/```$/, "")
      .trim();
  }

  return JSON.parse(cleaned);
}

// ======================================================
// ENVIRONMENT VARIABLES
// ======================================================

const GEMINI_API_KEY =
  Deno.env.get("GEMINI_API_KEY");

const SUPABASE_URL =
  Deno.env.get("SUPABASE_URL");

const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

// ======================================================
// CHECK ENVIRONMENT
// ======================================================

if (!GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY");
}

if (!SUPABASE_URL) {
  console.error("Missing SUPABASE_URL");
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    "Missing SUPABASE_SERVICE_ROLE_KEY"
  );
}

// ======================================================
// SUPABASE ADMIN CLIENT
// ======================================================

const supabaseAdmin = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY
);

// ======================================================
// EDGE FUNCTION
// ======================================================

Deno.serve(async (req) => {
  // ====================================================
  // CORS PREFLIGHT
  // ====================================================

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  try {
    // ==================================================
    // METHOD
    // ==================================================

    if (req.method !== "POST") {
      return jsonResponse(
        {
          success: false,
          error: "Only POST requests are allowed.",
        },
        405
      );
    }

    // ==================================================
    // ENVIRONMENT
    // ==================================================

    if (!GEMINI_API_KEY) {
      return jsonResponse(
        {
          success: false,
          error:
            "GEMINI_API_KEY is not configured.",
        },
        500
      );
    }

    if (
      !SUPABASE_URL ||
      !SUPABASE_SERVICE_ROLE_KEY
    ) {
      return jsonResponse(
        {
          success: false,
          error:
            "Supabase environment variables are missing.",
        },
        500
      );
    }

    // ==================================================
    // AUTH
    // ==================================================

    const authHeader =
      req.headers.get("Authorization");

    if (!authHeader) {
      return jsonResponse(
        {
          success: false,
          error: "Missing authorization.",
        },
        401
      );
    }

    const token = authHeader
      .replace("Bearer ", "")
      .trim();

    if (!token) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid authorization token.",
        },
        401
      );
    }

    // ==================================================
    // GET USER
    // ==================================================

    const {
      data: { user },
      error: userError,
    } =
      await supabaseAdmin.auth.getUser(
        token
      );

    if (userError || !user) {
      console.error(
        "Auth error:",
        userError
      );

      return jsonResponse(
        {
          success: false,
          error:
            "Invalid user session. Please sign in again.",
        },
        401
      );
    }

    // ==================================================
    // READ BODY
    // ==================================================

    let body;

    try {
      body = await req.json();
    } catch (error) {
      console.error(
        "Request JSON error:",
        error
      );

      return jsonResponse(
        {
          success: false,
          error:
            "Invalid JSON request body.",
        },
        400
      );
    }

    const {
      frontImage,
      backImage,
      leftImage,
      rightImage,
      analysisId,
    } = body;

    // ==================================================
    // CHECK FOUR IMAGES
    // ==================================================

    if (
      !frontImage ||
      !backImage ||
      !leftImage ||
      !rightImage
    ) {
      return jsonResponse(
        {
          success: false,
          error:
            "All four images are required: front, back, left and right.",
        },
        400
      );
    }

    // ==================================================
    // IMAGE DATA
    // ==================================================

    const imageUrls = [
      {
        name: "front",
        url: frontImage,
      },
      {
        name: "back",
        url: backImage,
      },
      {
        name: "left",
        url: leftImage,
      },
      {
        name: "right",
        url: rightImage,
      },
    ];

    const imageParts = [];

    // ==================================================
    // DOWNLOAD IMAGES
    // ==================================================

    for (const image of imageUrls) {
      console.log(
        `Downloading ${image.name} image`
      );

      const imageResponse =
        await fetch(image.url);

      if (!imageResponse.ok) {
        throw new Error(
          `Unable to download ${image.name} image. HTTP ${imageResponse.status}`
        );
      }

      const contentType =
        imageResponse.headers.get(
          "content-type"
        ) || "image/jpeg";

      const arrayBuffer =
        await imageResponse.arrayBuffer();

      const bytes =
        new Uint8Array(arrayBuffer);

      let binary = "";

      const chunkSize = 8192;

      for (
        let i = 0;
        i < bytes.length;
        i += chunkSize
      ) {
        const chunk =
          bytes.subarray(
            i,
            Math.min(
              i + chunkSize,
              bytes.length
            )
          );

        binary += String.fromCharCode(
          ...chunk
        );
      }

      const base64 =
        btoa(binary);

      imageParts.push({
        inline_data: {
          mime_type: contentType,
          data: base64,
        },
      });
    }

    // ==================================================
    // GEMINI PROMPT
    // ==================================================

    const prompt = `
You are an AI fitness analysis assistant.

You will receive four body images in this exact order:

1. Front
2. Back
3. Left side
4. Right side

Analyze only visible physical characteristics.

Do not diagnose medical conditions.
Do not claim that the person has an injury or disease.
Do not estimate sensitive personal attributes.

Provide fitness-oriented observations such as:

- visible posture patterns
- general alignment
- mobility considerations
- exercise balance
- training priorities
- general fitness recommendations

Create a practical weekly fitness schedule.

Return ONLY valid JSON.

Use exactly this structure:

{
  "summary": "General fitness observations",
  "observations": [
    "Observation 1",
    "Observation 2"
  ],
  "posture": {
    "front": [],
    "back": [],
    "left": [],
    "right": []
  },
  "training_focus": [
    "Core stability",
    "Upper body strength",
    "Mobility"
  ],
  "schedule": [
    {
      "day": "Monday",
      "workout": "Upper Body + Core"
    },
    {
      "day": "Tuesday",
      "workout": "Lower Body"
    },
    {
      "day": "Wednesday",
      "workout": "Rest / Mobility"
    },
    {
      "day": "Thursday",
      "workout": "Upper Body"
    },
    {
      "day": "Friday",
      "workout": "Lower Body + Core"
    },
    {
      "day": "Saturday",
      "workout": "Light Cardio / Mobility"
    },
    {
      "day": "Sunday",
      "workout": "Rest"
    }
  ],
  "nutrition_focus": [
    "Meet daily calorie target",
    "Prioritize adequate protein"
  ]
}

Do not use markdown.
Do not use code fences.
Return JSON only.
`;

    // ==================================================
    // CALL GEMINI
    // ==================================================

    console.log(
      "Sending images to Gemini..."
    );

    const geminiUrl =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
      GEMINI_API_KEY;

    const geminiResponse =
      await fetch(geminiUrl, {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
                ...imageParts,
              ],
            },
          ],

          generationConfig: {
            temperature: 0.3,
            responseMimeType:
              "application/json",
          },
        }),
      });

    // ==================================================
    // READ GEMINI RESPONSE
    // ==================================================

    const geminiText =
      await geminiResponse.text();

    console.log(
      "Gemini HTTP status:",
      geminiResponse.status
    );

    if (!geminiResponse.ok) {
      console.error(
        "Gemini error:",
        geminiText
      );

      let geminiError = null;

      try {
        geminiError =
          JSON.parse(geminiText);
      } catch {
        geminiError = null;
      }

      throw new Error(
        geminiError?.error?.message ||
          `Gemini request failed. HTTP ${geminiResponse.status}`
      );
    }

    if (!geminiText) {
      throw new Error(
        "Gemini returned an empty response."
      );
    }

    // ==================================================
    // PARSE GEMINI RESPONSE
    // ==================================================

    let geminiData;

    try {
      geminiData =
        JSON.parse(geminiText);
    } catch (error) {
      console.error(
        "Gemini returned invalid JSON:",
        geminiText
      );

      throw new Error(
        "Gemini returned invalid JSON."
      );
    }

    // ==================================================
    // EXTRACT GENERATED TEXT
    // ==================================================

    const generatedText =
      geminiData
        ?.candidates?.[0]
        ?.content?.parts?.[0]
        ?.text;

    if (!generatedText) {
      console.error(
        "Unexpected Gemini response:",
        JSON.stringify(
          geminiData,
          null,
          2
        )
      );

      throw new Error(
        "Gemini returned an empty analysis."
      );
    }

    // ==================================================
    // PARSE ANALYSIS
    // ==================================================

    let analysis;

    try {
      analysis =
        cleanGeminiJson(
          generatedText
        );
    } catch (error) {
      console.error(
        "Could not parse analysis:",
        generatedText
      );

      throw new Error(
        "Gemini returned invalid analysis JSON."
      );
    }

    // ==================================================
    // SAVE TO DATABASE
    // ==================================================

    if (analysisId) {
      const {
        error: updateError,
      } =
        await supabaseAdmin
          .from("body_analyses")
          .update({
            analysis_result:
              analysis,

            updated_at:
              new Date().toISOString(),
          })
          .eq(
            "id",
            analysisId
          )
          .eq(
            "user_id",
            user.id
          );

      if (updateError) {
        console.error(
          "Database update error:",
          updateError
        );

        throw new Error(
          updateError.message
        );
      }
    } else {
      const {
        error: insertError,
      } =
        await supabaseAdmin
          .from("body_analyses")
          .insert({
            user_id:
              user.id,

            analysis_result:
              analysis,

            front_image:
              frontImage,

            back_image:
              backImage,

            left_image:
              leftImage,

            right_image:
              rightImage,
          });

      if (insertError) {
        console.error(
          "Database insert error:",
          insertError
        );

        throw new Error(
          insertError.message
        );
      }
    }

    // ==================================================
    // SUCCESS
    // ==================================================

    return jsonResponse({
      success: true,
      analysis,
    });
  } catch (error) {
    // ==================================================
    // ERROR
    // ==================================================

    console.error(
      "analyze-body error:",
      error
    );

    return jsonResponse(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unknown server error.",
      },
      500
    );
  }
});
