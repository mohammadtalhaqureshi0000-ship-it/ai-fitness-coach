import { useState } from "react";
import { supabase } from "../supabase/supabase";
import "./BodyAnalysis.css";

export default function BodyAnalysis() {
const [images, setImages] = useState({
front: null,
back: null,
left: null,
right: null,
});

const [loading, setLoading] = useState(false);
const [analysis, setAnalysis] = useState(null);
const [error, setError] = useState("");

const handleImageChange = (position, file) => {
if (!file) return;


if (!file.type.startsWith("image/")) {
  setError(`${position} must be an image file.`);
  return;
}

setImages((prev) => ({
  ...prev,
  [position]: file,
}));

setError("");
setAnalysis(null);


};

const uploadImage = async (file, position, userId) => {
if (!file) {
throw new Error(`${position} image is required.`);
}

const extension =
  file.name.split(".").pop()?.toLowerCase() || "jpg";

const fileName =
  `${userId}/${position}-${Date.now()}.${extension}`;

const { error: uploadError } =
  await supabase.storage
    .from("image")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

if (uploadError) {
  throw new Error(
    `Unable to upload ${position} image: ${uploadError.message}`
  );
}

const { data } =
  supabase.storage
    .from("image")
    .getPublicUrl(fileName);

const publicUrl = data?.publicUrl;

if (!publicUrl) {
  throw new Error(
    `Unable to get ${position} image URL.`
  );
}

return publicUrl;

};

const analyzeBody = async () => {
setLoading(true);
setError("");
setAnalysis(null);


try {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw sessionError;
  }

  if (!session?.access_token) {
    throw new Error("Please sign in first.");
  }

  const user = session.user;

  if (!user?.id) {
    throw new Error(
      "Unable to identify current user."
    );
  }

  if (!images.front) {
    throw new Error(
      "Please select the front image."
    );
  }

  if (!images.back) {
    throw new Error(
      "Please select the back image."
    );
  }

  if (!images.left) {
    throw new Error(
      "Please select the left-side image."
    );
  }

  if (!images.right) {
    throw new Error(
      "Please select the right-side image."
    );
  }

  const frontImage = await uploadImage(
    images.front,
    "front",
    user.id
  );

  const backImage = await uploadImage(
    images.back,
    "back",
    user.id
  );

  const leftImage = await uploadImage(
    images.left,
    "left",
    user.id
  );

  const rightImage = await uploadImage(
    images.right,
    "right",
    user.id
  );

  const response = await fetch(
    "/api/analyze",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        frontImage,
        backImage,
        leftImage,
        rightImage,
      }),
    }
  );

  const responseText =
    await response.text();

  if (!responseText) {
    throw new Error(
      `Analysis API returned an empty response. HTTP ${response.status}`
    );
  }

  let result;

  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error(
      "Analysis API returned invalid JSON."
    );
  }

  if (!response.ok) {
    throw new Error(
      result?.error ||
        `Request failed with status ${response.status}`
    );
  }

  if (!result?.success) {
    throw new Error(
      result?.error ||
        "Body analysis failed."
    );
  }

  if (!result.analysis) {
    throw new Error(
      "Gemini returned no analysis."
    );
  }

  setAnalysis(result.analysis);
} catch (err) {
  console.error(
    "Body analysis error:",
    err
  );

  setError(
    err?.message ||
      "Unable to analyze body."
  );
} finally {
  setLoading(false);
}


};

const renderImage = (position, label) => {
const file = images[position];


return (
  <div className="body-upload-card">
    <h3>{label}</h3>

    <div className="body-image-preview">
      {file ? (
        <img
          src={URL.createObjectURL(file)}
          alt={`${label} preview`}
        />
      ) : (
        <span>{label}</span>
      )}
    </div>

    <input
      type="file"
      accept="image/*"
      onChange={(event) =>
        handleImageChange(
          position,
          event.target.files?.[0]
        )
      }
    />
  </div>
);


};

return ( <div className="body-analysis"> <div className="body-analysis-header"> <p className="body-analysis-eyebrow">
AI FITNESS ANALYSIS </p>


    <h1>Body Analysis</h1>

    <p>
      Upload four views of your body
      to generate a fitness-focused
      analysis and weekly schedule.
    </p>
  </div>

  <div className="body-analysis-upload-grid">
    {renderImage("front", "Front View")}
    {renderImage("back", "Back View")}
    {renderImage("left", "Left Side")}
    {renderImage("right", "Right Side")}
  </div>

  <button
    type="button"
    className="analyze-body-button"
    onClick={analyzeBody}
    disabled={loading}
  >
    {loading
      ? "AI is analyzing..."
      : "Analyze My Body"}
  </button>

  {error && (
    <div className="error-message">
      {error}
    </div>
  )}

  {loading && (
    <div className="analysis-loading">
      <div className="loading-spinner" />

      <h3>
        AI is analyzing your photos...
      </h3>

      <p>
        Uploading images and generating
        your personalized fitness plan.
      </p>
    </div>
  )}

  {analysis && (
    <div className="analysis-result">
      <div className="analysis-result-header">
        <p>AI FITNESS REPORT</p>

        <h2>Your Body Analysis</h2>

        <span>
          Personalized fitness recommendations
        </span>
      </div>

      <div className="analysis-card">
        <h3>Summary</h3>

        <p>{analysis.summary}</p>
      </div>

      <div className="analysis-card">
        <h3>Observations</h3>

        <ul>
          {analysis.observations?.map(
            (item, index) => (
              <li key={index}>
                {item}
              </li>
            )
          )}
        </ul>
      </div>

      <div className="analysis-card">
        <h3>Posture</h3>

        <div className="posture-grid">
          <div>
            <strong>Front</strong>

            <ul>
              {analysis.posture?.front?.map(
                (item, index) => (
                  <li key={index}>
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <strong>Back</strong>

            <ul>
              {analysis.posture?.back?.map(
                (item, index) => (
                  <li key={index}>
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <strong>Left</strong>

            <ul>
              {analysis.posture?.left?.map(
                (item, index) => (
                  <li key={index}>
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <strong>Right</strong>

            <ul>
              {analysis.posture?.right?.map(
                (item, index) => (
                  <li key={index}>
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="analysis-card">
        <h3>Training Focus</h3>

        <div className="training-tags">
          {analysis.training_focus?.map(
            (item, index) => (
              <span key={index}>
                {item}
              </span>
            )
          )}
        </div>
      </div>

      <div className="analysis-card">
        <h3>Weekly Schedule</h3>

        <div className="schedule-list">
          {analysis.schedule?.map(
            (item, index) => (
              <div
                className="schedule-item"
                key={index}
              >
                <strong>
                  {item.day}
                </strong>

                <span>
                  {item.workout}
                </span>
              </div>
            )
          )}
        </div>
      </div>

      <div className="analysis-card">
        <h3>Nutrition Focus</h3>

        <ul>
          {analysis.nutrition_focus?.map(
            (item, index) => (
              <li key={index}>
                {item}
              </li>
            )
          )}
        </ul>
      </div>
    </div>
  )}
</div>

);
}
