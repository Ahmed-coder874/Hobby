import { Layout } from "@/components/layout";
import { Link } from "wouter";
import {
  useGetAnalyticsSummary,
  useGetWeeklyAnalytics,
  useGetDistributionAnalytics,
  useGetRecommendations,
  useGetProgress,
  useGetHobbies,
  useGetInsights,
  useGetCoachTips,
} from "@workspace/api-client-react";
import { useGetMe } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Target,
  Flame,
  Activity,
  PlusCircle,
  Lightbulb,
  ArrowRight,
  Calendar,
  Trophy,
  TrendingUp,
  TrendingDown,
  Minus,
  Download,
  BookOpen,
  Zap,
  MessageSquare,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { format, parseISO } from "date-fns";
import { generatePDFReport } from "@/lib/pdf-export";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

const insightIcons: Record<string, React.ReactNode> = {
  productivity: <TrendingUp className="w-4 h-4 text-chart-2" />,
  consistency: <Flame className="w-4 h-4 text-destructive" />,
  improvement: <Zap className="w-4 h-4 text-chart-4" />,
  achievement: <Trophy className="w-4 h-4 text-secondary" />,
};

const trendIcon = (trend: string) => {
  if (trend === "up") return <TrendingUp className="w-3 h-3 text-green-500" />;
  if (trend === "down") return <TrendingDown className="w-3 h-3 text-destructive" />;
  return <Minus className="w-3 h-3 text-muted-foreground" />;
};

export default function Dashboard() {
  const { data: user } = useGetMe();
  const { data: summary, isLoading: loadingSummary } = useGetAnalyticsSummary();
  const { data: weeklyData, isLoading: loadingWeekly } = useGetWeeklyAnalytics();
  const { data: distributionData, isLoading: loadingDist } = useGetDistributionAnalytics();
  const { data: recommendations, isLoading: loadingRecs } = useGetRecommendations();
  const { data: recentProgress, isLoading: loadingProgress } = useGetProgress();
  const { data: hobbies } = useGetHobbies();
  const { data: insights, isLoading: loadingInsights } = useGetInsights();
  const { data: coachTips, isLoading: loadingCoach } = useGetCoachTips();

  const recentEntries = recentProgress?.slice(0, 5) || [];

  const handleDownloadReport = () => {
    if (!summary || !user) return;
    generatePDFReport({
      email: user.email,
      summary: {
        totalHobbies: summary.totalHobbies,
        totalHours: summary.totalHours,
        totalTasks: summary.totalTasks,
        streakDays: summary.streakDays,
        longestStreak: summary.longestStreak,
        mostActiveHobby: summary.mostActiveHobby,
      },
      hobbies: (hobbies || []).map((h) => ({
        name: h.name,
        category: h.category,
        totalHours: h.totalHours,
        score: h.score,
      })),
      recentProgress: (recentProgress || []).slice(0, 10).map((e) => ({
        hobbyName: e.hobbyName,
        hoursSpent: e.hoursSpent,
        tasksCompleted: e.tasksCompleted,
        date: e.date,
        notes: e.notes,
      })),
      insights: (insights || []).map((i) => ({
        title: i.title,
        description: i.description,
        value: i.value,
      })),
    });
  };

  const streakLevel =
    (summary?.streakDays || 0) >= 30
      ? "legendary"
      : (summary?.streakDays || 0) >= 14
      ? "elite"
      : (summary?.streakDays || 0) >= 7
      ? "hot"
      : (summary?.streakDays || 0) >= 3
      ? "warming"
      : "cold";

  const streakColors: Record<string, string> = {
    legendary: "from-yellow-500/20 to-orange-500/20 border-yellow-500/30",
    elite: "from-orange-500/15 to-red-500/15 border-orange-500/25",
    hot: "from-red-500/10 to-orange-400/10 border-red-400/20",
    warming: "from-amber-400/10 to-yellow-400/10 border-amber-400/15",
    cold: "from-muted/30 to-muted/10 border-border",
  };

  return (
    <Layout>
      <div className="space-y-8 pb-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              {user ? `Welcome back, ${user.email.split("@")[0]}. ` : ""}Here's how your journey is unfolding.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleDownloadReport}
              disabled={!summary}
            >
              <Download className="w-4 h-4" />
              Download Report
            </Button>
            <Link href="/progress">
              <Button size="sm" className="gap-2 shadow-md">
                <PlusCircle className="w-4 h-4" />
                Log Progress
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Hours"
            value={summary ? `${summary.totalHours.toFixed(1)}h` : "—"}
            sub="time invested"
            icon={<Clock className="w-4 h-4 text-chart-2" />}
            loading={loadingSummary}
            color="bg-chart-2/10"
          />
          <StatCard
            title="Tasks Done"
            value={summary?.totalTasks?.toString() ?? "—"}
            sub="milestones"
            icon={<Target className="w-4 h-4 text-chart-3" />}
            loading={loadingSummary}
            color="bg-chart-3/10"
          />
          <StatCard
            title="Total Hobbies"
            value={summary?.totalHobbies?.toString() ?? "—"}
            sub="skills tracked"
            icon={<BookOpen className="w-4 h-4 text-primary" />}
            loading={loadingSummary}
            color="bg-primary/10"
          />
          <StatCard
            title="Star Hobby"
            value={summary?.mostActiveHobby ?? "None yet"}
            sub="most active"
            icon={<Activity className="w-4 h-4 text-chart-4" />}
            loading={loadingSummary}
            color="bg-chart-4/10"
          />
        </div>

        {/* Streak Widget */}
        <div className={`rounded-2xl border bg-gradient-to-r ${streakColors[streakLevel]} p-5`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="text-4xl">{streakLevel === "legendary" ? "🏆" : streakLevel === "elite" ? "🔥" : streakLevel === "hot" ? "🔥" : streakLevel === "warming" ? "✨" : "🌱"}</div>
              <div>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Active Streak</p>
                {loadingSummary ? (
                  <Skeleton className="h-9 w-24 mt-1" />
                ) : (
                  <p className="text-4xl font-serif font-bold text-foreground">
                    {summary?.streakDays ?? 0} <span className="text-xl font-normal text-muted-foreground">days</span>
                  </p>
                )}
                <p className="text-sm text-muted-foreground mt-0.5">
                  {streakLevel === "legendary"
                    ? "Legendary consistency — you're in the top 1% of learners"
                    : streakLevel === "elite"
                    ? "Elite habit! Two weeks strong — keep the momentum"
                    : streakLevel === "hot"
                    ? "You're on fire! 7+ days — a real habit is forming"
                    : streakLevel === "warming"
                    ? "Building momentum — log progress daily to extend your streak"
                    : "Start today — your first streak day begins now"}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Longest Ever</p>
              {loadingSummary ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="flex items-center gap-2 justify-end">
                  <Trophy className="w-5 h-5 text-secondary" />
                  <p className="text-2xl font-serif font-bold text-foreground">
                    {summary?.longestStreak ?? 0}
                    <span className="text-sm font-normal text-muted-foreground ml-1">days</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Hobby Score Cards */}
        {hobbies && hobbies.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-serif font-bold text-foreground">Skill Scores</h2>
              <Link href="/hobbies">
                <Button variant="ghost" size="sm" className="text-primary text-sm gap-1">
                  Manage <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {hobbies.map((hobby) => (
                <HobbyScoreCard key={hobby.id} hobby={hobby} />
              ))}
            </div>
          </div>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 border border-border/60 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-serif">Weekly Activity</CardTitle>
              <CardDescription>Hours invested over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingWeekly ? (
                <Skeleton className="w-full h-[260px]" />
              ) : weeklyData && weeklyData.some((d) => d.hours > 0) ? (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        tickFormatter={(val) => format(parseISO(val), "EEE")}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        tickFormatter={(v) => `${v}h`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "var(--radius)",
                          fontSize: "12px",
                        }}
                        labelFormatter={(val) => format(parseISO(val as string), "EEE, MMM d")}
                        formatter={(v: number) => [`${v}h`, "Hours"]}
                      />
                      <Bar
                        dataKey="hours"
                        fill="hsl(var(--primary))"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart icon={<Clock className="w-8 h-8" />} message="No activity logged this week." />
              )}
            </CardContent>
          </Card>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-serif">Focus Split</CardTitle>
              <CardDescription>Where your time goes</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingDist ? (
                <Skeleton className="w-full h-[260px]" />
              ) : distributionData && distributionData.length > 0 ? (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={distributionData}
                        cx="50%"
                        cy="45%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="totalHours"
                        nameKey="hobbyName"
                        stroke="none"
                      >
                        {distributionData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [`${value.toFixed(1)}h`, "Time Spent"]}
                        contentStyle={{
                          borderRadius: "var(--radius)",
                          border: "1px solid hsl(var(--border))",
                          backgroundColor: "hsl(var(--card))",
                          fontSize: "12px",
                        }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart icon={<Activity className="w-8 h-8" />} message="Log progress to see your focus split." />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Insights + Recent Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-serif flex items-center gap-2">
                <Zap className="w-4 h-4 text-secondary" />
                Insight Engine
              </CardTitle>
              <CardDescription>Data-driven patterns from your activity</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingInsights ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="w-full h-16" />
                  ))}
                </div>
              ) : insights && insights.length > 0 ? (
                <div className="space-y-3">
                  {insights.map((insight, i) => (
                    <div
                      key={i}
                      className="flex gap-3 p-3 rounded-xl bg-muted/40 border border-border/50 hover:bg-muted/60 transition-colors"
                    >
                      <div className="mt-0.5 shrink-0">
                        {insightIcons[insight.type] ?? <Lightbulb className="w-4 h-4 text-muted-foreground" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">{insight.title}</p>
                          <div className="flex items-center gap-1 shrink-0">
                            {trendIcon(insight.trend)}
                            <span className="text-xs font-medium text-muted-foreground">{insight.value}</span>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">
                          {insight.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-border rounded-xl">
                  <Zap className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Log more progress to unlock insights.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-lg font-serif">Recent Progress</CardTitle>
                <CardDescription>Your latest sessions</CardDescription>
              </div>
              <Link href="/progress">
                <Button variant="ghost" size="sm" className="text-primary text-xs gap-1">
                  All entries <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {loadingProgress ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="w-full h-14" />
                  ))}
                </div>
              ) : recentEntries.length > 0 ? (
                <div className="space-y-2">
                  {recentEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors border border-transparent hover:border-border/50"
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <Target className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{entry.hobbyName}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.hoursSpent}h · {entry.tasksCompleted} tasks
                        </p>
                      </div>
                      <div className="text-xs text-muted-foreground whitespace-nowrap flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(parseISO(entry.date), "MMM d")}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-border rounded-xl">
                  <p className="text-sm text-muted-foreground">No sessions yet.</p>
                  <Link href="/progress">
                    <Button variant="link" className="mt-1 text-primary text-sm h-auto p-0">
                      Log your first entry →
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Hobby Coach + Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border border-border/60 shadow-sm bg-gradient-to-br from-card to-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-serif flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary" />
                Hobby Coach
              </CardTitle>
              <CardDescription>Personalized improvement tips</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingCoach ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="w-full h-20" />
                  ))}
                </div>
              ) : coachTips && coachTips.length > 0 ? (
                <div className="space-y-3">
                  {coachTips.map((tip, i) => (
                    <div key={i} className="p-3 rounded-xl bg-background border border-border/60 shadow-sm">
                      <div className="flex items-center justify-between mb-1.5">
                        <Badge
                          variant="secondary"
                          className={`text-xs ${
                            tip.urgency === "high"
                              ? "bg-destructive/10 text-destructive"
                              : tip.urgency === "medium"
                              ? "bg-secondary/20 text-secondary-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {tip.urgency === "high" ? "⚡ Action needed" : tip.urgency === "medium" ? "💡 Tip" : "✨ Pro tip"}
                        </Badge>
                        {tip.hobbyName && (
                          <span className="text-xs font-medium text-muted-foreground">{tip.hobbyName}</span>
                        )}
                      </div>
                      <p className="text-sm text-foreground leading-relaxed">{tip.tip}</p>
                      <p className="text-xs text-muted-foreground mt-1.5">{tip.category}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-border rounded-xl">
                  <MessageSquare className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Add hobbies to get coach tips.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border border-border/60 shadow-sm bg-gradient-to-br from-card to-accent/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-serif flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-secondary" />
                Recommended Next
              </CardTitle>
              <CardDescription>Skills matched to your profile</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingRecs ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="w-full h-20" />
                  ))}
                </div>
              ) : recommendations && recommendations.length > 0 ? (
                <div className="space-y-3">
                  {recommendations.slice(0, 4).map((rec, i) => (
                    <div key={i} className="p-3 rounded-xl bg-background border border-border/60 shadow-sm">
                      <div className="flex justify-between items-start mb-1">
                        <p className="font-semibold text-sm text-foreground">{rec.name}</p>
                        <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full shrink-0 ml-2">
                          {rec.matchScore}%
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{rec.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-border rounded-xl">
                  <p className="text-sm text-muted-foreground">Log more data to get recommendations.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function StatCard({
  title,
  value,
  sub,
  icon,
  loading,
  color,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  loading: boolean;
  color: string;
}) {
  return (
    <Card className="border border-border/60 shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{title}</p>
          <div className={`p-1.5 rounded-lg ${color}`}>{icon}</div>
        </div>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <p className="text-2xl font-serif font-bold text-foreground truncate">{value}</p>
        )}
        <p className="text-xs text-muted-foreground mt-1">{sub}</p>
      </CardContent>
    </Card>
  );
}

function HobbyScoreCard({ hobby }: { hobby: { name: string; category: string; totalHours: number; score: number } }) {
  const scoreColor =
    hobby.score >= 70
      ? "bg-chart-1"
      : hobby.score >= 40
      ? "bg-secondary"
      : "bg-chart-4";
  const scoreBg =
    hobby.score >= 70
      ? "bg-chart-1/15 text-chart-1"
      : hobby.score >= 40
      ? "bg-secondary/20 text-secondary-foreground"
      : "bg-chart-4/15 text-chart-4";

  return (
    <Card className="border border-border/60 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-foreground truncate">{hobby.name}</p>
            <p className="text-xs text-muted-foreground">{hobby.category}</p>
          </div>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${scoreBg} shrink-0 ml-2`}>
            {hobby.score}/100
          </span>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Skill Score</span>
            <span>{hobby.totalHours.toFixed(1)}h logged</span>
          </div>
          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${scoreColor}`}
              style={{ width: `${hobby.score}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyChart({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="h-[260px] w-full flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
      <div className="opacity-30 mb-2">{icon}</div>
      <p className="text-sm">{message}</p>
    </div>
  );
}
