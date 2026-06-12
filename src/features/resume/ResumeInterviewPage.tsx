import type { AppDataSnapshot } from "../../types";
import { Badge, EmptyState, InsightBoard, MetricStrip, PageHeader, SignalCard } from "../../components";

export function ResumeInterviewPage({ data }: { data: AppDataSnapshot }) {
  const linkedResumes = data.resumeVersions.filter((resume) => resume.file_path).length;
  const storyCount = data.interviewStories.length;
  const topStories = data.interviewStories.slice(0, 4);
  const primaryResume = data.resumeVersions.find((resume) => resume.target_lane.includes("Industrial")) ?? data.resumeVersions[0];
  const strongestStory = data.interviewStories[0];
  return (
    <div className="page-stack">
      <PageHeader eyebrow="Proof" title="Resume Bank" detail="Lightweight proof-bank surface for lane-specific resumes and STAR stories." />
      <MetricStrip
        items={[
          { label: "Resume versions", value: data.resumeVersions.length, tone: "blue" },
          { label: "Linked files", value: linkedResumes, tone: linkedResumes > 0 ? "green" : "orange" },
          { label: "STAR stories", value: storyCount, tone: "gold" },
          { label: "Planned banks", value: "Bullets / templates", tone: "neutral" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Primary resume",
            title: primaryResume?.name ?? "No resume version",
            detail: primaryResume ? `${primaryResume.target_lane}. ${primaryResume.notes}` : "Add resume versions to anchor interview and application prep.",
            meta: primaryResume?.file_path ? "Linked" : "Path needed",
            tone: primaryResume?.file_path ? "green" : "orange"
          },
          {
            eyebrow: "Best proof story",
            title: strongestStory?.title ?? "No STAR story",
            detail: strongestStory ? `${strongestStory.skill_shown} / best for ${strongestStory.best_used_for || "general prep"}.` : "Seed or add STAR stories before live interviews.",
            meta: strongestStory ? "Interview proof" : "Empty",
            tone: strongestStory ? "gold" : "blue"
          },
          {
            eyebrow: "Honest scope",
            title: "Writable proof bank is planned",
            detail: "Current phase indexes seeded resumes and stories; bullet-bank editing is intentionally labeled future work.",
            meta: "Planned",
            tone: "neutral"
          }
        ]}
      />
      <section className="two-column">
        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Resume versions</span>
              <h2>Local Draft Index</h2>
            </div>
          </div>
          <div className="compact-list">
            {data.resumeVersions.map((resume) => (
              <div className="compact-row" key={resume.id}>
                <div>
                  <strong>{resume.name}</strong>
                  <span>{resume.target_lane}</span>
                  <span>{resume.notes}</span>
                </div>
                <Badge value={resume.file_path ? "Linked" : "Path needed"} tone={resume.file_path ? "green" : "orange"} />
              </div>
            ))}
            {data.resumeVersions.length === 0 ? <EmptyState title="No resume versions" detail="Track lane-specific versions before interview prep." /> : null}
          </div>
        </article>
        <article className="panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">Interview proof</span>
              <h2>STAR Stories</h2>
            </div>
          </div>
          <div className="story-list">
            {topStories.map((story) => (
              <div className="story-card" key={story.id}>
                <strong>{story.title}</strong>
                <span>{story.skill_shown}</span>
                <p>{story.result}</p>
                <Badge value={story.best_used_for || "General prep"} tone="gold" />
              </div>
            ))}
            {topStories.length === 0 ? <EmptyState title="No interview stories" detail="Add STAR stories before live interview cycles." /> : null}
          </div>
        </article>
      </section>
      <section className="signal-grid">
        <SignalCard eyebrow="Implemented now" title="Resume versions and STAR stories" detail="Seeded and visible in the local database for demo prep." tone="green" />
        <SignalCard eyebrow="Planned next" title="Bullet bank, answers, and templates" detail="Not yet writable in this phase, so the UI labels them honestly as planned." tone="blue" />
        <SignalCard eyebrow="Operating rule" title="Keep files local" detail="Paths can point to private local files; no resumes are uploaded or synced." tone="gold" />
      </section>
    </div>
  );
}

