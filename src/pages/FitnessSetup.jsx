import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function FitnessSetup() {
  const navigate = useNavigate();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [fitnessData, setFitnessData] = useState({
    age: "",
    gender: "male",
    height: "",
    weight: "",
    goalWeight: "",
    activity: "moderate",
    goal: "maintenance",
    workoutDays: "4",
    workoutTime: "45",
  });

  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    veryActive: 1.9,
  };

  const calculations = useMemo(() => {
    const age = Number(fitnessData.age);
    const height = Number(fitnessData.height);
    const weight = Number(fitnessData.weight);

    if (
      !age ||
      !height ||
      !weight ||
      age <= 0 ||
      height <= 0 ||
      weight <= 0
    ) {
      return null;
    }

    const heightMeters = height / 100;

    const bmi =
      weight / (heightMeters * heightMeters);

    let bmr;

    if (fitnessData.gender === "male") {
      bmr =
        10 * weight +
        6.25 * height -
        5 * age +
        5;
    } else {
      bmr =
        10 * weight +
        6.25 * height -
        5 * age -
        161;
    }

    const multiplier =
      activityMultipliers[fitnessData.activity] || 1.55;

    const tdee = bmr * multiplier;

    let calories = tdee;

    if (fitnessData.goal === "weight-loss") {
      calories = tdee - 500;
    }

    if (fitnessData.goal === "weight-gain") {
      calories = tdee + 300;
    }

    if (fitnessData.goal === "muscle") {
      calories = tdee + 200;
    }

    calories = Math.max(1200, calories);

    let bmiCategory = "Normal";

    if (bmi < 18.5) {
      bmiCategory = "Underweight";
    } else if (bmi < 25) {
      bmiCategory = "Normal";
    } else if (bmi < 30) {
      bmiCategory = "Overweight";
    } else {
      bmiCategory = "Obesity";
    }

    let score = 50;

    if (bmi >= 18.5 && bmi < 25) {
      score += 20;
    } else if (bmi >= 25 && bmi < 30) {
      score += 12;
    } else {
      score += 7;
    }

    if (fitnessData.activity === "veryActive") {
      score += 15;
    } else if (fitnessData.activity === "active") {
      score += 12;
    } else if (fitnessData.activity === "moderate") {
      score += 9;
    } else if (fitnessData.activity === "light") {
      score += 6;
    } else {
      score += 3;
    }

    score += Math.min(
      (Number(fitnessData.workoutDays) || 0) * 2,
      10
    );

    return {
      bmi: bmi.toFixed(1),
      bmiCategory,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      calories: Math.round(calories),
      fitnessScore: Math.min(
        100,
        Math.round(score)
      ),
    };
  }, [fitnessData]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFitnessData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!calculations) {
      setError(
        "Please enter valid fitness information."
      );
      return;
    }

    setSaving(true);

    try {
      /*
       * Save the fitness data temporarily.
       *
       * This lets Dashboard.jsx read the data
       * even though we are not using Supabase yet.
       */
      localStorage.setItem(
        "fitnessData",
        JSON.stringify({
          ...fitnessData,
          calculations,
        })
      );

      /*
       * Redirect to the separate dashboard page.
       */
      navigate("/dashboard");
    } catch (err) {
      console.error(
        "Fitness setup error:",
        err
      );

      setError(
        "Unable to create your fitness plan."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fitness-setup-page">
      <div className="fitness-setup-container">

        <div className="fitness-setup-header">
          <div className="fitness-logo">
            FIT
          </div>

          <p className="dashboard-eyebrow">
            AI FITNESS SETUP
          </p>

          <h1>
            Let's build your fitness plan
          </h1>

          <p>
            Enter your information to calculate
            your BMI, calories, fitness score
            and workout recommendations.
          </p>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form
          className="fitness-setup-form"
          onSubmit={handleSubmit}
        >

          <div className="fitness-form-grid">

            {/* AGE */}
            <div className="form-group">
              <label htmlFor="age">
                Age
              </label>

              <input
                id="age"
                name="age"
                type="number"
                min="13"
                max="100"
                value={fitnessData.age}
                onChange={handleChange}
                placeholder="25"
                required
              />
            </div>

            {/* GENDER */}
            <div className="form-group">
              <label htmlFor="gender">
                Gender
              </label>

              <select
                id="gender"
                name="gender"
                value={fitnessData.gender}
                onChange={handleChange}
              >
                <option value="male">
                  Male
                </option>

                <option value="female">
                  Female
                </option>
              </select>
            </div>

            {/* HEIGHT */}
            <div className="form-group">
              <label htmlFor="height">
                Height (cm)
              </label>

              <input
                id="height"
                name="height"
                type="number"
                min="100"
                max="250"
                value={fitnessData.height}
                onChange={handleChange}
                placeholder="175"
                required
              />
            </div>

            {/* CURRENT WEIGHT */}
            <div className="form-group">
              <label htmlFor="weight">
                Current Weight (kg)
              </label>

              <input
                id="weight"
                name="weight"
                type="number"
                min="25"
                max="300"
                step="0.1"
                value={fitnessData.weight}
                onChange={handleChange}
                placeholder="75"
                required
              />
            </div>

            {/* GOAL WEIGHT */}
            <div className="form-group">
              <label htmlFor="goalWeight">
                Goal Weight (kg)
              </label>

              <input
                id="goalWeight"
                name="goalWeight"
                type="number"
                min="25"
                max="300"
                step="0.1"
                value={fitnessData.goalWeight}
                onChange={handleChange}
                placeholder="68"
                required
              />
            </div>

            {/* ACTIVITY */}
            <div className="form-group">
              <label htmlFor="activity">
                Activity Level
              </label>

              <select
                id="activity"
                name="activity"
                value={fitnessData.activity}
                onChange={handleChange}
              >
                <option value="sedentary">
                  Sedentary
                </option>

                <option value="light">
                  Light — 1–3 days/week
                </option>

                <option value="moderate">
                  Moderate — 3–5 days/week
                </option>

                <option value="active">
                  Active — 6–7 days/week
                </option>

                <option value="veryActive">
                  Very Active
                </option>
              </select>
            </div>

            {/* GOAL */}
            <div className="form-group">
              <label htmlFor="goal">
                Fitness Goal
              </label>

              <select
                id="goal"
                name="goal"
                value={fitnessData.goal}
                onChange={handleChange}
              >
                <option value="weight-loss">
                  Weight Loss
                </option>

                <option value="weight-gain">
                  Weight Gain
                </option>

                <option value="muscle">
                  Build Muscle
                </option>

                <option value="maintenance">
                  Maintenance
                </option>
              </select>
            </div>

            {/* WORKOUT DAYS */}
            <div className="form-group">
              <label htmlFor="workoutDays">
                Workout Days / Week
              </label>

              <select
                id="workoutDays"
                name="workoutDays"
                value={fitnessData.workoutDays}
                onChange={handleChange}
              >
                <option value="2">
                  2 days
                </option>

                <option value="3">
                  3 days
                </option>

                <option value="4">
                  4 days
                </option>

                <option value="5">
                  5 days
                </option>

                <option value="6">
                  6 days
                </option>
              </select>
            </div>

            {/* WORKOUT TIME */}
            <div className="form-group">
              <label htmlFor="workoutTime">
                Workout Duration
              </label>

              <select
                id="workoutTime"
                name="workoutTime"
                value={fitnessData.workoutTime}
                onChange={handleChange}
              >
                <option value="30">
                  30 minutes
                </option>

                <option value="45">
                  45 minutes
                </option>

                <option value="60">
                  60 minutes
                </option>

                <option value="90">
                  90 minutes
                </option>
              </select>
            </div>

          </div>

          {/* CALCULATION PREVIEW */}

          {calculations && (
            <div className="calculation-preview">

              <div className="calculation-item">
                <span>BMI</span>

                <strong>
                  {calculations.bmi}
                </strong>

                <small>
                  {calculations.bmiCategory}
                </small>
              </div>

              <div className="calculation-item">
                <span>BMR</span>

                <strong>
                  {calculations.bmr}
                </strong>

                <small>
                  kcal/day
                </small>
              </div>

              <div className="calculation-item">
                <span>TDEE</span>

                <strong>
                  {calculations.tdee}
                </strong>

                <small>
                  kcal/day
                </small>
              </div>

              <div className="calculation-item">
                <span>Calories</span>

                <strong>
                  {calculations.calories}
                </strong>

                <small>
                  kcal/day
                </small>
              </div>

              <div className="calculation-item">
                <span>Fitness Score</span>

                <strong>
                  {calculations.fitnessScore}
                </strong>

                <small>
                  /100
                </small>
              </div>

            </div>
          )}

          {/* CREATE BUTTON */}

          <button
            type="submit"
            className="btn-primary fitness-submit"
            disabled={saving}
          >
            {saving
              ? "Creating..."
              : "Create My Fitness Plan"}
          </button>

        </form>

      </div>
    </div>
  );
}