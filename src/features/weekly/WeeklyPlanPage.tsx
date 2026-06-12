import type { AppDataSnapshot } from "../../types";
import { isOpenPipelineStatus } from "../../lib/dashboardRules";
import { formatDate } from "../../lib/dateUtils";
import { percentOf } from "../../lib/formatUtils";
import { Badge, InsightBoard, MetricStrip, PageHeader, ProgressMeter } from "../../components";

export function WeeklyPlanPage({ data }: { data: AppDataSnapshot }) {
  const average = data.weeklyPlan.goals.length === 0 ? 0 : Math.round(data.weeklyPlan.goals.reduce((sum, goal) => sum + percentOf(goal.actual, goal.goal), 0) / data.weeklyPlan.goals.length);
  const completedGoals = data.weeklyPlan.goals.filter((goal) => percentOf(goal.actual, goal.goal) >= 100).length;
  const behindGoal = data.weeklyPlan.goals
    .filter((goal) => percentOf(goal.actual, goal.goal) < 70)
    .sort((left, right) => percentOf(left.actual, left.goal) - percentOf(right.actual, right.goal))[0];
  const strongestGoal = [...data.weeklyPlan.goals].sort((left, right) => percentOf(right.actual, right.goal) - percentOf(left.actual, left.goal))[0];
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Execution"
        title="Weekly Plan"
        detail={`${formatDate(data.weeklyPlan.week_start_date)} through ${formatDate(data.weeklyPlan.week_end_date)}`}
      />
      <MetricStrip
        items={[
          { label: "Average pace", value: `${average}%`, tone: "gold" },
          { label: "Goals hit", value: `${completedGoals}/${data.weeklyPlan.goals.length}`, tone: completedGoals > 0 ? "green" : "orange" },
          { label: "Open follow-ups", value: data.tasks.filter((task) => task.status === "Open").length, tone: "blue" },
          { label: "Active apps", value: data.applications.filter((application) => isOpenPipelineStatus(application.status)).length, tone: "green" }
        ]}
      />
      <InsightBoard
        items={[
          {
            eyebrow: "Week health",
            title: `${average}% average pace`,
            detail: completedGoals === data.weeklyPlan.goals.length ? "All tracked weekly goals are at or above plan." : `${completedGoals} goals are already at target.`,
            meta: `${completedGoals}/${data.weeklyPlan.goals.length}`,
            tone: average >= 80 ? "green" : average >= 50 ? "gold" : "orange"
          },
          {
            eyebrow: "Biggest gap",
            title: behindGoal?.label ?? "No weak goal",
            detail: behindGoal ? `${behindGoal.actual}/${behindGoal.goal} completed. This is the best place to add a task.` : "No weekly goal is below 70% pace.",
            meta: behindGoal ? `${percentOf(behindGoal.actual, behindGoal.goal)}%` : "Clean",
            tone: behindGoal ? "orange" : "green"
          },
          {
            eyebrow: "Best progress",
            title: strongestGoal?.label ?? "No goals loaded",
            detail: strongestGoal ? `${strongestGoal.actual}/${strongestGoal.goal} completed.` : "Weekly goals will appear after the database seed loads.",
            meta: strongestGoal ? `${percentOf(strongestGoal.actual, strongestGoal.goal)}%` : "Empty",
            tone: strongestGoal?.tone ?? "neutral"
          }
        ]}
      />
      <section className="goal-grid">
        {data.weeklyPlan.goals.map((goal) => {
          const pct = percentOf(goal.actual, goal.goal);
          return (
            <article className="goal-card" key={goal.label}>
              <div>
                <span className="eyebrow">{goal.label}</span>
                <strong>
                  {goal.actual}/{goal.goal}
                </strong>
              </div>
              <ProgressMeter value={pct} tone={goal.tone} />
              <Badge value={`${pct}%`} tone={goal.tone} />
            </article>
          );
        })}
      </section>
      <section className="panel">
        <span className="eyebrow">Notes</span>
        <p className="muted-paragraph">{data.weeklyPlan.notes}</p>
      </section>
    </div>
  );
}

