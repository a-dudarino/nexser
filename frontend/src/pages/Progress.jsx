import EmptyState from "../components/EmptyState";

export default function Progress() {
  return (
    <section>
      <h1 className="page-title">Progress</h1>
      <p className="page-subtitle">Your learning progress and milestones.</p>
      <EmptyState
        title="No progress data yet"
        description="Progress tracking is not available in Stage 0. This section will be enabled in a later release."
      />
    </section>
  );
}
