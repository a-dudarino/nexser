import EmptyState from "../components/EmptyState";

export default function Syllabus() {
  return (
    <section>
      <h1 className="page-title">My Syllabus</h1>
      <p className="page-subtitle">Your uploaded syllabus and extracted topics.</p>
      <EmptyState
        title="No syllabus uploaded yet"
        description="Syllabus upload and topic extraction are not available in Stage 0. This section will be enabled in a later release."
      />
    </section>
  );
}
