import { Layout } from "@/components/layout";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  useGetHobbies,
  useAddHobby,
  useDeleteHobby,
  getGetHobbiesQueryKey,
  getGetAnalyticsSummaryQueryKey,
  getGetRecommendationsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Clock, Calendar, Search, Trophy } from "lucide-react";
import { format, parseISO } from "date-fns";

const CATEGORIES = [
  "Fitness", "Music", "Coding", "Photography", "Art",
  "Reading", "Cooking", "Gaming", "Sports", "Writing",
  "Language Learning", "Other",
];

const hobbySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  category: z.string().min(1, "Please select a category"),
  description: z.string().optional(),
});

function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 70 ? "bg-chart-1" : score >= 40 ? "bg-secondary" : "bg-chart-4";
  const label =
    score >= 70 ? "Advanced" : score >= 40 ? "Intermediate" : "Beginner";
  const labelColor =
    score >= 70 ? "text-chart-1" : score >= 40 ? "text-secondary-foreground" : "text-chart-4";

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center text-xs">
        <span className="text-muted-foreground">Skill Score</span>
        <span className={`font-semibold ${labelColor}`}>
          {score}/100 · {label}
        </span>
      </div>
      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

export default function Hobbies() {
  const { data: hobbies, isLoading } = useGetHobbies();
  const addHobby = useAddHobby();
  const deleteHobby = useDeleteHobby();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const form = useForm<z.infer<typeof hobbySchema>>({
    resolver: zodResolver(hobbySchema),
    defaultValues: { name: "", category: "", description: "" },
  });

  const onSubmit = (data: z.infer<typeof hobbySchema>) => {
    addHobby.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetHobbiesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAnalyticsSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecommendationsQueryKey() });
          setIsAddOpen(false);
          form.reset();
          toast({ title: "Hobby added", description: "Your new skill journey begins." });
        },
        onError: (err: any) => {
          toast({ title: "Error", description: err?.message || "Failed to add hobby", variant: "destructive" });
        },
      }
    );
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`Remove "${name}" from your tracker?`)) {
      deleteHobby.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetHobbiesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetAnalyticsSummaryQueryKey() });
            toast({ title: "Hobby removed", description: "It has been removed from your tracker." });
          },
          onError: (err: any) => {
            toast({ title: "Error", description: err?.message || "Failed to delete hobby", variant: "destructive" });
          },
        }
      );
    }
  };

  const filteredHobbies =
    hobbies?.filter(
      (h) =>
        h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        h.category.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

  const topHobby = hobbies?.slice().sort((a, b) => b.score - a.score)[0];

  return (
    <Layout>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">My Hobbies</h1>
            <p className="text-muted-foreground mt-1">Track and score the skills you are cultivating.</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search hobbies..."
                className="pl-9 h-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button className="shrink-0 gap-2 shadow-sm h-9 text-sm">
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Hobby</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="font-serif text-xl">Start a new journey</DialogTitle>
                  <DialogDescription>Add a hobby or skill you want to cultivate.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Watercolor Painting" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CATEGORIES.map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                  {cat}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Why do you want to learn this?" className="resize-none" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter className="pt-2">
                      <Button type="submit" disabled={addHobby.isPending} className="w-full gap-2">
                        {addHobby.isPending ? "Adding..." : "Add Hobby"}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Top hobby callout */}
        {!isLoading && topHobby && topHobby.score > 0 && (
          <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-secondary/10 to-chart-2/10 border border-secondary/20">
            <Trophy className="w-8 h-8 text-secondary shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                Top skill: <span className="text-primary">{topHobby.name}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Score {topHobby.score}/100 · {topHobby.totalHours.toFixed(1)}h logged · Keep going!
              </p>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/4" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredHobbies.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredHobbies.map((hobby) => (
              <Card
                key={hobby.id}
                className="border border-border/60 shadow-sm flex flex-col hover:-translate-y-1 hover:shadow-md transition-all duration-200"
              >
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg font-serif leading-snug">{hobby.name}</CardTitle>
                    <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/15 shrink-0 ml-2 text-xs">
                      {hobby.category}
                    </Badge>
                  </div>
                  {hobby.description && (
                    <CardDescription className="line-clamp-2 text-xs mt-1">{hobby.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="pb-3 flex-1">
                  <div className="flex items-center gap-5 text-sm text-muted-foreground mb-4">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      <Clock className="w-4 h-4 text-chart-2" />
                      {hobby.totalHours.toFixed(1)}h
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      {format(parseISO(hobby.createdAt), "MMM yyyy")}
                    </div>
                  </div>
                  <ScoreBar score={hobby.score} />
                </CardContent>
                <CardFooter className="pt-0 border-t border-border/40 px-5 py-2.5 flex justify-between bg-muted/20">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 -ml-2 text-xs h-8"
                    onClick={() => handleDelete(hobby.id, hobby.name)}
                    disabled={deleteHobby.isPending}
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                    Remove
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-border rounded-2xl bg-card/50">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
              <Plus className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-serif font-bold text-foreground">No hobbies found</h3>
            <p className="text-muted-foreground mt-2 max-w-md text-sm">
              {searchQuery
                ? "No hobbies matching your search."
                : "Your tracker is empty. Add a hobby to begin your journey."}
            </p>
            {!searchQuery && (
              <Button className="mt-6 gap-2" onClick={() => setIsAddOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Your First Hobby
              </Button>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
