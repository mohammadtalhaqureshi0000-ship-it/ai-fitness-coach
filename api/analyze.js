import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY
);

export default async function handler(req, res) {
  res.setHeader(
    "Access-Control-Allow-Origin",
    "*"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type"
  );

  res.setHeader(
    "Access-Control-Allow-Methods",
    "POST, OPTIONS"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed",
    });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "GEMINI_API_KEY is not configured.",
      });
    }

    const {
      frontImage,
      backImage,
      leftImage,
      rightImage,
    } = req.body || {};

    if (
      !frontImage ||
      !backImage ||
      !leftImage ||
      !rightImage
    ) {
      return res.status(400).json({
        success: false,
        error: "All four images are required.",
      });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });

    const prompt = `
You are a fitness planning assistant.

Analyze the four provided body-view images.

The purpose is fitness planning only.

Do not diagnose medical conditions.
Do not make claims about diseases or injuries.
Do not estimate sensitive personal attributes.

Return ONLY valid JSON.

Use exactly this structure:

{
  "summary": "short fitness-focused summary",
  "observations": [
    "observation 1",
    "observation 2"
  ],
  "posture": {
    "front": [],
    "back": [],
    "left": [],
    "right": []
  },
  "training_focus": [
    "focus 1",
    "focus 2"
  ],
  "schedule": [
    {
      "day": "Monday",
      "workout": "Workout description"
    },
    {
      "day": "Tuesday",
      "workout": "Workout description"
    },
    {
      "day": "Wednesday",
      "workout": "Workout description"
    },
    {
      "day": "Thursday",
      "workout": "Workout description"
    },
    {
      "day": "Friday",
      "workout": "Workout description"
    },
    {
      "day": "Saturday",
      "workout": "Workout description"
    },
    {
      "day": "Sunday",
      "workout": "Rest or recovery"
    }
  ],
  "nutrition_focus": [
    "general nutrition recommendation 1",
    "general nutrition recommendation 2"
  ]
}

Keep all recommendations general and fitness-focused.
Do not diagnose or identify medical conditions.
`;

    const front = await imageToBase64(frontImage);
    const back = await imageToBase64(backImage);
    const left = await imageToBase64(leftImage);
    const right = await imageToBase64(rightImage);

    const imageParts = [
      {
        inlineData: {
          mimeType: front.mimeType,
          data: front.data,
        },
      },
      {
        inlineData: {
          mimeType: back.mimeType,
          data: back.data,
        },
      },
      {
        inlineData: {
          mimeType: left.mimeType,
          data: left.data,
        },
      },
      {
        inlineData: {
          mimeType: right.mimeType,
          data: right.data,
        },
      },
    ];

    const result = await model.generateContent([
      prompt,
      ...imageParts,
    ]);

    const text = result.response.text();

    console.log("Gemini response:", text);

    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let analysis;

    try {
      analysis = JSON.parse(cleaned);
    } catch (parseError) {
      console.error(
        "Gemini JSON parse error:",
        parseError
      );

      return res.status(500).json({
        success: false,
        error: "Gemini returned invalid JSON.",
        raw: text,
      });
    }

    return res.status(200).json({
      success: true,
      analysis,
    });
  } catch (error) {
    console.error("Gemini API error:", error);

    return res.status(500).json({
      success: false,
      error:
        error?.message ||
        "Failed to analyze images.",
    });
  }
}

async function imageToBase64(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Unable to download image. HTTP ${response.status}`
    );
  }

  const contentType =
    response.headers.get("content-type") ||
    "image/jpeg";

  if (!contentType.startsWith("image/")) {
    throw new Error(
      "Supabase URL did not return an image."
    );
  }

  const buffer = await response.arrayBuffer();

  return {
    data: Buffer.from(buffer).toString("base64"),
    mimeType: contentType,
  };
}