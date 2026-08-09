import { useState } from "react";
import { supabase } from "../supabase/supabase";

const FUNCTION_URL =
  "https://zsjkldglnnqbncjpzfjt.supabase.co/functions/v1/analyze-body";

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

  // --------------------------------------------------
  // Select image
  // --------------------------------------------------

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
  };

  // --------------------------------------------------
  // Upload image to Supabase Storage
  // Bucket: image
  // --------------------------------------------------

  const uploadImage = async (file, position, userId) => {
    if (!file) {
      throw new Error(`${position} image is required.`);
    }

    const extension =
      file.name.split(".").pop()?.toLowerCase() || "jpg";

    const fileName = `${userId}/${position}-${Date.now()}.${extension}`;

    const { error: uploadError } =
      await supabase.storage
        .from("image")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

    if (uploadError) {
      console.error(
        `Upload ${position} error:`,
        uploadError
      );

      throw new Error(
        `Unable to upload ${position} image: ${uploadError.message}`
      );
    }

    // --------------------------------------------------
    // Get public URL
    // --------------------------------------------------

    const {
      data: publicUrlData,
    } = supabase.storage
      .from("image")
      .getPublicUrl(fileName);

    const publicUrl =
      publicUrlData?.publicUrl;

    if (!publicUrl) {
      throw new Error(
        `Unable to get ${position} image URL.`
      );
    }

    return publicUrl;
  };

  // --------------------------------------------------
  // Analyze body
  // --------------------------------------------------

  const analyzeBody = async () => {
    setLoading(true);
    setError("");
    setAnalysis(null);

    try {
      // ------------------------------------------------
      // 1. Check session
      // ------------------------------------------------

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session?.access_token) {
        throw new Error(
          "Please sign in first."
        );
      }

      const user = session.user;

      if (!user?.id) {
        throw new Error(
          "Unable to identify current user."
        );
      }

      // ------------------------------------------------
      // 2. Check all four images
      // ------------------------------------------------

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

      // ------------------------------------------------
      // 3. Upload images
      // ------------------------------------------------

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

      console.log("Uploaded images:", {
        frontImage,
        backImage,
        leftImage,
        rightImage,
      });

      // ------------------------------------------------
      // 4. Call Edge Function
      // ------------------------------------------------

      const response = await fetch(
        FUNCTION_URL,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${session.access_token}`,

            apikey:
              "sb_publishable_Zi2oT3JrDeO5KYPjMsWmxA_hois_KC7",
          },

          body: JSON.stringify({
            frontImage,
            backImage,
            leftImage,
            rightImage,
          }),
        }
      );

      // ------------------------------------------------
      // 5. Read response safely
      // ------------------------------------------------

      const responseText =
        await response.text();

      console.log(
        "Edge Function status:",
        response.status
      );

      console.log(
        "Edge Function response:",
        responseText
      );

      if (!responseText) {
        throw new Error(
          `Edge Function returned an empty response. HTTP ${response.status}`
        );
      }

      let result;

      try {
        result =
          JSON.parse(responseText);
      } catch (jsonError) {
        console.error(
          "Invalid JSON:",
          responseText
        );

        throw new Error(
          "Edge Function returned invalid JSON."
        );
      }

      // ------------------------------------------------
      // 6. HTTP error
      // ------------------------------------------------

      if (!response.ok) {
        throw new Error(
          result?.error ||
            `Request failed with status ${response.status}`
        );
      }

      // ------------------------------------------------
      // 7. Application error
      // ------------------------------------------------

      if (!result?.success) {
        throw new Error(
          result?.error ||
            "Body analysis failed."
        );
      }

      // ------------------------------------------------
      // 8. Make sure analysis exists
      // ------------------------------------------------

      if (!result.analysis) {
        throw new Error(
          "Gemini returned no analysis."
        );
      }

      console.log(
        "Gemini analysis:",
        result.analysis
      );

      // ------------------------------------------------
      // 9. Show result
      // ------------------------------------------------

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

  return (
    <div className="body-analysis-page">

      {/* HEADER */}

      <div className="body-analysis-header">
        <div>
          <p className="body-analysis-eyebrow">
            AI FITNESS ANALYSIS
          </p>

          <h1>
            Body Analysis
          </h1>

          <p>
            Upload four views of your body
            to generate a fitness-focused
            analysis and weekly schedule.
          </p>
        </div>
      </div>

      {/* IMAGE UPLOADS */}

      <div className="body-analysis-upload-grid">

        {/* FRONT */}

        <div className="body-upload-card">
          <h3>Front View</h3>

          <div className="body-image-preview">
            {images.front ? (
              <img
                src={URL.createObjectURL(
                  images.front
                )}
                alt="Front preview"
              />
            ) : (
              <span>
                Front
              </span>
            )}
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={(event) =>
              handleImageChange(
                "front",
                event.target.files?.[0]
              )
            }
          />
        </div>

        {/* BACK */}

        <div className="body-upload-card">
          <h3>Back View</h3>

          <div className="body-image-preview">
            {images.back ? (
              <img
                src={URL.createObjectURL(
                  images.back
                )}
                alt="Back preview"
              />
            ) : (
              <span>
                Back
              </span>
            )}
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={(event) =>
              handleImageChange(
                "back",
                event.target.files?.[0]
              )
            }
          />
        </div>

        {/* LEFT */}

        <div className="body-upload-card">
          <h3>Left Side</h3>

          <div className="body-image-preview">
            {images.left ? (
              <img
                src={URL.createObjectURL(
                  images.left
                )}
                alt="Left preview"
              />
            ) : (
              <span>
                Left
              </span>
            )}
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={(event) =>
              handleImageChange(
                "left",
                event.target.files?.[0]
              )
            }
          />
        </div>

        {/* RIGHT */}

        <div className="body-upload-card">
          <h3>Right Side</h3>

          <div className="body-image-preview">
            {images.right ? (
              <img
                src={URL.createObjectURL(
                  images.right
                )}
                alt="Right preview"
              />
            ) : (
              <span>
                Right
              </span>
            )}
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={(event) =>
              handleImageChange(
                "right",
                event.target.files?.[0]
              )
            }
          />
        </div>

      </div>

      {/* ANALYZE BUTTON */}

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

      {/* ERROR */}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* LOADING */}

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

      {/* RESULT */}

      {analysis && (
        <div className="analysis-result">

          <div className="analysis-result-header">
            <p>
              AI FITNESS REPORT
            </p>

            <h2>
              Your Body Analysis
            </h2>

            <span>
              Personalized fitness recommendations
            </span>
          </div>

          {/* SUMMARY */}

          <div className="analysis-card">
            <h3>
              Summary
            </h3>

            <p>
              {analysis.summary}
            </p>
          </div>

          {/* OBSERVATIONS */}

          <div className="analysis-card">
            <h3>
              Observations
            </h3>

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

          {/* POSTURE */}

          <div className="analysis-card">
            <h3>
              Posture
            </h3>

            <div className="posture-grid">

              <div>
                <strong>
                  Front
                </strong>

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
                <strong>
                  Back
                </strong>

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
                <strong>
                  Left
                </strong>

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
                <strong>
                  Right
                </strong>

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

          {/* TRAINING */}

          <div className="analysis-card">
            <h3>
              Training Focus
            </h3>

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

          {/* SCHEDULE */}

          <div className="analysis-card">
            <h3>
              Weekly Schedule
            </h3>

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

          {/* NUTRITION */}

          <div className="analysis-card">
            <h3>
              Nutrition Focus
            </h3>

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
