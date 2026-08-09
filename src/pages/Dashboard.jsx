import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../supabase/supabase";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [fitnessData, setFitnessData] = useState(null);

  const [habits, setHabits] = useState({
    meals: false,
    water: false,
    workout: false,
    sleep: false,
  });

  useEffect(() => {
    const savedData = localStorage.getItem(
      "fitnessData"
    );

    if (!savedData) {
      navigate("/fitness-setup");
      return;
    }

    try {
      const parsedData = JSON.parse(savedData);

      setFitnessData(parsedData);
    } catch (error) {
      console.error(
        "Error reading fitness data:",
        error
      );

      navigate("/fitness-setup");
    }
  }, [navigate]);

  const toggleHabit = (habit) => {
    setHabits((prev) => ({
      ...prev,
      [habit]: !prev[habit],
    }));
  };

  const completedHabits =
    Object.values(habits).filter(Boolean).length;

  const openAI = () => {
    if (!user) {
      navigate("/signin");
      return;
    }

    navigate("/chatbot");
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();

    localStorage.removeItem("fitnessData");

    navigate("/signin");
  };

  if (!fitnessData) {
    return (
      <div className="loading-page">
        <div>
          <div className="fitness-logo">
            FIT
          </div>

          <h2>
            Loading your dashboard...
          </h2>
        </div>
      </div>
    );
  }

  const calculations =
    fitnessData.calculations;

  return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}

      <aside className="user-sidebar">

        <div className="user-sidebar-header">

          <div className="fitness-logo">
            FIT
          </div>

          <div>
            <h2>FitAI</h2>
            <span>
              Personal Fitness
            </span>
          </div>

        </div>

        <div className="user-sidebar-profile">

          <div className="user-avatar">
            {user?.email
              ?.charAt(0)
              ?.toUpperCase() || "U"}
          </div>

          <div className="user-profile-info">

            <strong>
              {user?.user_metadata?.full_name ||
                "Fitness User"}
            </strong>

            <span>
              {user?.email}
            </span>

          </div>

        </div>

        <nav className="user-nav">

          <Link
            to="/dashboard"
            className="active"
          >
            <span>⌂</span>
            Dashboard
          </Link>

          <Link to="/body-analysis">
            <span>◉</span>
            Body Analysis
          </Link>

          <Link to="/goals">
            <span>◎</span>
            My Goals
          </Link>

          <Link to="/diet-plan">
            <span>🥗</span>
            Diet Plan
          </Link>

          <Link to="/workout-plan">
            <span>💪</span>
            Workout Plan
          </Link>

          <Link to="/habits">
            <span>✓</span>
            Daily Habits
          </Link>

          <button
            type="button"
            className="nav-button"
            onClick={openAI}
          >
            <span>✦</span>
            AI Coach
          </button>

          <Link to="/progress">
            <span>↗</span>
            Progress
          </Link>

        </nav>

        <div className="user-sidebar-bottom">

          <Link
            to="/profile"
            className="sidebar-bottom-link"
          >
            ⚙ Profile
          </Link>

          <button
            className="user-logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>

      </aside>

      {/* MAIN */}

      <main className="user-main">

        <header className="user-header">

          <div>

            <p className="dashboard-eyebrow">
              YOUR FITNESS JOURNEY
            </p>

            <h1>
              Welcome back,{" "}
              {user?.user_metadata?.full_name ||
                "there"}!
            </h1>

            <p>
              Here's your personalized fitness
              overview.
            </p>

          </div>

          <button
            type="button"
            className="ai-coach-button"
            onClick={openAI}
          >
            ✦ Ask AI Coach
          </button>

        </header>

        {/* STATS */}

        <section className="fitness-stats">

          <div className="fitness-stat-card">

            <div className="fitness-stat-icon">
              ⚖
            </div>

            <div>
              <span>
                Current Weight
              </span>

              <strong>
                {fitnessData.weight} kg
              </strong>

              <small>
                Goal: {fitnessData.goalWeight} kg
              </small>
            </div>

          </div>

          <div className="fitness-stat-card">

            <div className="fitness-stat-icon">
              🔥
            </div>

            <div>
              <span>
                Daily Calories
              </span>

              <strong>
                {calculations?.calories || 0}
              </strong>

              <small>
                kcal target
              </small>
            </div>

          </div>

          <div className="fitness-stat-card">

            <div className="fitness-stat-icon">
              ⚡
            </div>

            <div>
              <span>BMI</span>

              <strong>
                {calculations?.bmi || "--"}
              </strong>

              <small>
                {calculations?.bmiCategory || ""}
              </small>
            </div>

          </div>

          <div className="fitness-stat-card">

            <div className="fitness-stat-icon">
              ★
            </div>

            <div>
              <span>
                Fitness Score
              </span>

              <strong>
                {calculations?.fitnessScore || 0}
              </strong>

              <small>
                /100
              </small>
            </div>

          </div>

        </section>

        {/* DASHBOARD GRID */}

        <section className="dashboard-grid">

          {/* HABITS */}

          <div className="dashboard-card">

            <div className="dashboard-card-header">

              <div>
                <h2>
                  Today's Habits
                </h2>

                <p>
                  {completedHabits}/4 completed
                </p>
              </div>

              <Link to="/habits">
                View All
              </Link>

            </div>

            <div className="habit-list">

              {[
                [
                  "meals",
                  "Healthy Meals",
                  "Follow today's meal plan",
                ],
                [
                  "water",
                  "Drink Water",
                  "Target 2.5L",
                ],
                [
                  "workout",
                  "Workout",
                  `${fitnessData.workoutTime} minutes`,
                ],
                [
                  "sleep",
                  "Sleep",
                  "Target 7–8 hours",
                ],
              ].map(
                ([key, title, description]) => (
                  <button
                    key={key}
                    type="button"
                    className={
                      habits[key]
                        ? "habit-item completed"
                        : "habit-item"
                    }
                    onClick={() =>
                      toggleHabit(key)
                    }
                  >

                    <span className="habit-check">
                      {habits[key]
                        ? "✓"
                        : ""}
                    </span>

                    <span>
                      <strong>
                        {title}
                      </strong>

                      <small>
                        {description}
                      </small>
                    </span>

                  </button>
                )
              )}

            </div>

          </div>

          {/* METRICS */}

          <div className="dashboard-card">

            <div className="dashboard-card-header">

              <div>
                <h2>
                  Your Fitness Metrics
                </h2>

                <p>
                  Calculated from your profile
                </p>
              </div>

              <Link to="/fitness-setup">
                Update
              </Link>

            </div>

            <div className="metrics-grid">

              <div>
                <span>BMR</span>

                <strong>
                  {calculations?.bmr || 0}
                </strong>

                <small>
                  kcal/day
                </small>
              </div>

              <div>
                <span>TDEE</span>

                <strong>
                  {calculations?.tdee || 0}
                </strong>

                <small>
                  kcal/day
                </small>
              </div>

              <div>
                <span>BMI</span>

                <strong>
                  {calculations?.bmi || "--"}
                </strong>

                <small>
                  {calculations?.bmiCategory}
                </small>
              </div>

              <div>
                <span>Workout</span>

                <strong>
                  {fitnessData.workoutDays}
                </strong>

                <small>
                  days/week
                </small>
              </div>

            </div>

          </div>

          {/* NUTRITION */}

          <div className="dashboard-card">

            <div className="dashboard-card-header">

              <div>
                <h2>
                  Today's Nutrition
                </h2>

                <p>
                  AI recommended target
                </p>
              </div>

              <Link to="/diet-plan">
                View Plan
              </Link>

            </div>

            <div className="nutrition-total">

              <strong>
                {calculations?.calories || 0}
              </strong>

              <span>
                kcal / day
              </span>

            </div>

            <div className="macro-progress">

              <div>
                <span>Protein</span>
                <strong>30%</strong>

                <div>
                  <i
                    style={{
                      width: "30%",
                    }}
                  />
                </div>
              </div>

              <div>
                <span>
                  Carbohydrates
                </span>

                <strong>45%</strong>

                <div>
                  <i
                    style={{
                      width: "45%",
                    }}
                  />
                </div>
              </div>

              <div>
                <span>Fats</span>
                <strong>25%</strong>

                <div>
                  <i
                    style={{
                      width: "25%",
                    }}
                  />
                </div>
              </div>

            </div>

          </div>

          {/* WORKOUT */}

          <div className="dashboard-card">

            <div className="dashboard-card-header">

              <div>
                <h2>
                  Workout Schedule
                </h2>

                <p>
                  Your weekly target
                </p>
              </div>

              <Link to="/workout-plan">
                View Plan
              </Link>

            </div>

            <div className="workout-info">

              <div>
                <strong>
                  {fitnessData.workoutDays}
                </strong>

                <span>
                  Days / Week
                </span>
              </div>

              <div>
                <strong>
                  {fitnessData.workoutTime}
                </strong>

                <span>
                  Minutes
                </span>
              </div>

              <div>
                <strong>
                  {fitnessData.goal ===
                  "weight-loss"
                    ? "Fat Loss"
                    : fitnessData.goal ===
                      "weight-gain"
                    ? "Muscle"
                    : fitnessData.goal ===
                      "muscle"
                    ? "Muscle"
                    : "Maintain"}
                </strong>

                <span>
                  Goal
                </span>
              </div>

            </div>

            <button
              type="button"
              className="workout-start-button"
              onClick={() =>
                navigate("/workout-plan")
              }
            >
              Start Workout
            </button>

          </div>

        </section>

        {/* AI TOOLS */}

        <section className="dashboard-section">

          <div className="section-title">

            <h2>
              AI Fitness Tools
            </h2>

            <p>
              Personalized tools based on
              your fitness profile.
            </p>

          </div>

          <div className="ai-feature-grid">

            <Link
              to="/body-analysis"
              className="ai-feature-card"
            >
              <div className="ai-feature-icon">
                ◉
              </div>

              <h3>
                Body Analysis
              </h3>

              <p>
                Analyze posture, body
                landmarks and fitness
                measurements.
              </p>

              <span>
                Analyze Body →
              </span>
            </Link>

            <Link
              to="/diet-plan"
              className="ai-feature-card"
            >
              <div className="ai-feature-icon">
                🥗
              </div>

              <h3>
                AI Diet Plan
              </h3>

              <p>
                Generate meals and macros
                based on your calorie target.
              </p>

              <span>
                View Diet →
              </span>
            </Link>

            <Link
              to="/workout-plan"
              className="ai-feature-card"
            >
              <div className="ai-feature-icon">
                💪
              </div>

              <h3>
                AI Workout
              </h3>

              <p>
                Generate workouts based on
                your goal and schedule.
              </p>

              <span>
                View Workout →
              </span>
            </Link>

            <button
              type="button"
              className="ai-feature-card"
              onClick={openAI}
            >
              <div className="ai-feature-icon">
                ✦
              </div>

              <h3>
                AI Coach
              </h3>

              <p>
                Ask questions about your
                fitness plans and progress.
              </p>

              <span>
                Ask AI →
              </span>
            </button>

          </div>

        </section>

      </main>
    </div>
  );
}