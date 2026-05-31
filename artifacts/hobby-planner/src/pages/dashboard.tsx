import { Layout } from "@/components/layout";
import { Link } from "wouter";
import { 
  useGetAnalyticsSummary, 
  useGetWeeklyAnalytics, 
  useGetDistributionAnalytics,
  useGetRecommendations,
  useGetProgress
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Clock, 
  Target, 
  Flame, 
  Activity, 
  PlusCircle, 
  Lightbulb, 
  ArrowRight, 
  Calendar
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { format, parseISO } from "date-fns";

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetAnalyticsSummary();
  const { data: weeklyData, isLoading: loadingWeekly } = useGetWeeklyAnalytics();
  const { data: distributionData, isLoading: loadingDist } = useGetDistributionAnalytics();
  const { data: recommendations, isLoading: loadingRecs } = useGetRecommendations();
  const { data: recentProgress, isLoading: loadingProgress } = useGetProgress();

  const recentEntries = recentProgress?.slice(0, 5) || [];

  return (
    <Layout>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Here is how your journey is unfolding.</p>
          </div>
          <Link href="/progress">
            <Button size="lg" className="gap-2 shadow-md">
              <PlusCircle className="w-5 h-5" />
              Log Progress
            </Button>
          </Link>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Hours" 
            value={summary?.totalHours || 0} 
            icon={<Clock className="w-5 h-5 text-secondary" />} 
            loading={loadingSummary} 
          />
          <StatCard 
            title="Tasks Completed" 
            value={summary?.totalTasks || 0} 
            icon={<Target className="w-5 h-5 text-chart-3" />} 
            loading={loadingSummary} 
          />
          <StatCard 
            title="Active Streak" 
            value={`${summary?.streakDays || 0} days`} 
            icon={<Flame className="w-5 h-5 text-destructive" />} 
            loading={loadingSummary} 
          />
          <StatCard 
            title="Most Active" 
            value={summary?.mostActiveHobby || "None yet"} 
            icon={<Activity className="w-5 h-5 text-chart-4" />} 
            loading={loadingSummary} 
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 border-0 shadow-md">
            <CardHeader>
              <CardTitle className="text-xl font-serif">Weekly Activity</CardTitle>
              <CardDescription>Your time invested over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingWeekly ? (
                <Skeleton className="w-full h-[300px]" />
              ) : weeklyData && weeklyData.length > 0 ? (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        tickFormatter={(val) => format(parseISO(val), 'MMM d')}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'hsl(var(--border))',
                          borderRadius: 'var(--radius)',
                          boxShadow: 'var(--shadow-sm)'
                        }}
                        labelFormatter={(val) => format(parseISO(val as string), 'MMM d, yyyy')}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="hours" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={3} 
                        dot={{ r: 4, fill: 'hsl(var(--primary))' }} 
                        activeDot={{ r: 6, fill: 'hsl(var(--secondary))', stroke: 'none' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] w-full flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
                  <Clock className="w-8 h-8 mb-2 opacity-50" />
                  <p>No activity logged this week.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md">
            <CardHeader>
              <CardTitle className="text-xl font-serif">Focus Distribution</CardTitle>
              <CardDescription>Where your time goes</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingDist ? (
                <Skeleton className="w-full h-[300px]" />
              ) : distributionData && distributionData.length > 0 ? (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={distributionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={2}
                        dataKey="totalHours"
                        nameKey="hobbyName"
                        stroke="none"
                      >
                        {distributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => [`${value} hours`, 'Time Spent']}
                        contentStyle={{ borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))' }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] w-full flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
                  <PieChart className="w-8 h-8 mb-2 opacity-50" />
                  <p>Add some hobbies to see data.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-0 shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-xl font-serif">Recent Progress</CardTitle>
                <CardDescription>Your latest achievements</CardDescription>
              </div>
              <Link href="/progress">
                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {loadingProgress ? (
                <div className="space-y-4 mt-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="w-full h-16" />)}
                </div>
              ) : recentEntries.length > 0 ? (
                <div className="space-y-4 mt-4">
                  {recentEntries.map((entry) => (
                    <div key={entry.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <Target className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-foreground truncate">{entry.hobbyName}</h4>
                        <p className="text-sm text-muted-foreground truncate">
                          {entry.hoursSpent}h • {entry.tasksCompleted} tasks
                          {entry.notes && ` • ${entry.notes}`}
                        </p>
                      </div>
                      <div className="text-xs text-muted-foreground whitespace-nowrap flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(parseISO(entry.date), 'MMM d')}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-border rounded-xl mt-4">
                  <p className="text-muted-foreground">No progress entries yet.</p>
                  <Link href="/progress">
                    <Button variant="link" className="mt-2 text-primary">Log your first entry</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md bg-gradient-to-br from-card to-accent/20">
            <CardHeader>
              <CardTitle className="text-xl font-serif flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-secondary" />
                Coach's Recommendations
              </CardTitle>
              <CardDescription>Based on your current trajectory</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingRecs ? (
                <div className="space-y-4">
                  {[1, 2].map(i => <Skeleton key={i} className="w-full h-24" />)}
                </div>
              ) : recommendations && recommendations.length > 0 ? (
                <div className="space-y-4">
                  {recommendations.map((rec, i) => (
                    <div key={i} className="p-4 rounded-xl bg-background border border-border shadow-sm">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold text-foreground">{rec.name}</h4>
                        <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-1 rounded-full">
                          {rec.matchScore}% Match
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{rec.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-border rounded-xl bg-background">
                  <p className="text-muted-foreground">Log more data to get personalized suggestions.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, icon, loading }: { title: string; value: string | number; icon: React.ReactNode; loading: boolean }) {
  return (
    <Card className="border-0 shadow-md">
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="p-2 bg-muted rounded-full">
            {icon}
          </div>
        </div>
        <div className="mt-4">
          {loading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <h3 className="text-3xl font-serif font-bold tracking-tight text-foreground">{value}</h3>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
