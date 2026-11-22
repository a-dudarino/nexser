import EmptyState from "../components/EmptyState";

export default function Tutor() {
  return (
    <section>
      <h1 className="page-title">AI Tutor</h1>
      <p className="page-subtitle">Ask questions and get guided explanations.</p>
      <EmptyState
        title="AI Tutor not available yet"
        description="Tutoring and chat features are not available in Stage 0. This section will be enabled in a later release."
      />
    </section>
  );
}
