import EmptyState from "../components/EmptyState";

export default function Planner() {
  return (
    <section>
      <h1 className="page-title">Study Planner</h1>
      <p className="page-subtitle">Your study schedule and daily plan.</p>
      <EmptyState
        title="No study plan created yet"
        description="Planning and scheduling features are not available in Stage 0. This section will be enabled in a later release."
      />
    </section>
  );
}
