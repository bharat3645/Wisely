/**
 * Interview Mode Page
 * Wraps the InterviewMode component in the page layout
 */

import { PageLayout } from "@/layouts";
import { InterviewMode } from "@/components/InterviewMode";

const InterviewModePage = () => {
  return (
    <PageLayout
      title="Interview Mode"
      description="Real-time AI assistance for coding interviews, system design, and behavioral questions."
    >
      <div className="h-[calc(100vh-200px)] rounded-lg border bg-card">
        <InterviewMode isVisible={true} />
      </div>
    </PageLayout>
  );
};

export default InterviewModePage;
