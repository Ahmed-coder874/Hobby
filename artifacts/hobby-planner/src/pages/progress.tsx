import { Layout } from "@/components/layout";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useGetHobbies, 
  useAddProgress,
  useGetProgress,
  getGetProgressQueryKey,
  getGetHobbiesQueryKey,
  getGetWeeklyAnalyticsQueryKey,
  getGetDistributionAnalyticsQueryKey,
  getGetAnalyticsSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "wouter";
import { CheckCircle2, Target, Calendar, Clock, ArrowRight } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

const progressSchema = z.object({
  hobbyId: z.coerce.number().min(1, "Please select a hobby"),
  hoursSpent: z.coerce.number().min(0.1, "Must log at least 0.1 hours").max(24, "Cannot exceed 24 hours"),
  tasksCompleted: z.coerce.number().min(0, "Cannot be negative"),
  notes: z.string().optional(),
  date: z.string().min(1, "Please select a date"),
});

export default function Progress() {
  const { data: hobbies, isLoading: loadingHobbies } = useGetHobbies();
  const { data: recentProgress, isLoading: loadingProgress } = useGetProgress();
  const addProgress = useAddProgress();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof progressSchema>>({
    resolver: zodResolver(progressSchema),
    defaultValues: {
      hobbyId: 0,
      hoursSpent: 1,
      tasksCompleted: 1,
      notes: "",
      date: format(new Date(), 'yyyy-MM-dd'),
    },
  });

  const onSubmit = (data: z.infer<typeof progressSchema>) => {
    addProgress.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProgressQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetHobbiesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetWeeklyAnalyticsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDistributionAnalyticsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAnalyticsSummaryQueryKey() });
          
          form.reset({
            ...form.getValues(),
            notes: "",
            tasksCompleted: 1,
            hoursSpent: 1,
          });
          
          toast({
            title: "Progress logged",
            description: "Consistency is key. Great job!",
          });
        },
        onError: (err: any) => {
          toast({
            title: "Error",
            description: err?.message || "Failed to log progress",
            variant: "destructive",
          });
        },
      }
    );
  };

  const hasNoHobbies = !loadingHobbies && (!hobbies || hobbies.length === 0);

  return (
    <Layout>
      <div className="space-y-8 pb-12">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Log Progress</h1>
          <p className="text-muted-foreground mt-1">Record your efforts and watch your skills grow.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <Card className="border-0 shadow-md">
              <CardHeader className="bg-muted/30 border-b border-border">
                <CardTitle className="text-xl font-serif">New Entry</CardTitle>
                <CardDescription>What did you work on today?</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {hasNoHobbies ? (
                  <div className="text-center py-8">
                    <Target className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-medium text-foreground mb-2">You need a hobby first</h3>
                    <p className="text-muted-foreground mb-6">Create a hobby before logging progress.</p>
                    <Link href="/hobbies">
                      <Button className="gap-2">
                        Go to My Hobbies <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="hobbyId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Hobby</FormLabel>
                              <Select 
                                onValueChange={(val) => field.onChange(parseInt(val))} 
                                value={field.value ? field.value.toString() : ""}
                                disabled={loadingHobbies}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a hobby" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {hobbies?.map(hobby => (
                                    <SelectItem key={hobby.id} value={hobby.id.toString()}>{hobby.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="date"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Date</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="hoursSpent"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Hours Spent</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.1" min="0.1" max="24" {...field} />
                              </FormControl>
                              <FormDescription>Duration of your session</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="tasksCompleted"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Tasks Completed</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" {...field} />
                              </FormControl>
                              <FormDescription>Milestones or exercises done</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Journal Notes (Optional)</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="What went well? What did you struggle with?" 
                                className="min-h-[120px] resize-none bg-muted/20" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex justify-end pt-2 border-t border-border">
                        <Button 
                          type="submit" 
                          size="lg" 
                          disabled={addProgress.isPending || loadingHobbies} 
                          className="gap-2 px-8"
                        >
                          {addProgress.isPending ? "Logging..." : "Log Progress"}
                          {!addProgress.isPending && <CheckCircle2 className="w-5 h-5" />}
                        </Button>
                      </div>
                    </form>
                  </Form>
                )}
              </CardContent>
            </Card>
          </div>

          {/* History Section */}
          <div>
            <h3 className="font-serif font-bold text-xl mb-4 text-foreground">Recent History</h3>
            <div className="space-y-4">
              {loadingProgress ? (
                [1, 2, 3].map(i => <Skeleton key={i} className="w-full h-24" />)
              ) : recentProgress && recentProgress.length > 0 ? (
                recentProgress.slice(0, 10).map((entry) => (
                  <div key={entry.id} className="p-4 rounded-xl bg-card border border-border shadow-sm flex flex-col gap-2">
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-foreground">{entry.hobbyName}</h4>
                      <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(parseISO(entry.date), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="flex gap-4 text-sm font-medium">
                      <span className="flex items-center gap-1 text-secondary">
                        <Clock className="w-4 h-4" /> {entry.hoursSpent}h
                      </span>
                      <span className="flex items-center gap-1 text-chart-3">
                        <Target className="w-4 h-4" /> {entry.tasksCompleted} tasks
                      </span>
                    </div>
                    {entry.notes && (
                      <p className="text-sm text-muted-foreground mt-1 italic border-l-2 border-border pl-2 line-clamp-2">
                        "{entry.notes}"
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-6 text-center border-2 border-dashed border-border rounded-xl">
                  <p className="text-sm text-muted-foreground">Your history is empty.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
