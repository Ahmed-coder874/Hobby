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
  getGetRecommendationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Plus, Trash2, Clock, Calendar, Search } from "lucide-react";
import { format, parseISO } from "date-fns";

const CATEGORIES = [
  "Fitness", "Music", "Coding", "Photography", "Art", 
  "Reading", "Cooking", "Gaming", "Sports", "Writing", 
  "Language Learning", "Other"
];

const hobbySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  category: z.string().min(1, "Please select a category"),
  description: z.string().optional(),
});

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
    defaultValues: {
      name: "",
      category: "",
      description: "",
    },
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
          toast({
            title: "Hobby added",
            description: "Your new skill journey begins.",
          });
        },
        onError: (err: any) => {
          toast({
            title: "Error",
            description: err?.message || "Failed to add hobby",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`Are you sure you want to remove ${name} from your tracker?`)) {
      deleteHobby.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetHobbiesQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetAnalyticsSummaryQueryKey() });
            toast({
              title: "Hobby removed",
              description: "It has been removed from your tracker.",
            });
          },
          onError: (err: any) => {
            toast({
              title: "Error",
              description: err?.message || "Failed to delete hobby",
              variant: "destructive",
            });
          },
        }
      );
    }
  };

  const filteredHobbies = hobbies?.filter(h => 
    h.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    h.category.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <Layout>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">My Hobbies</h1>
            <p className="text-muted-foreground mt-1">Manage the skills you are cultivating.</p>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search hobbies..." 
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button className="shrink-0 gap-2 shadow-md">
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Hobby</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="font-serif text-xl">Start a new journey</DialogTitle>
                  <DialogDescription>
                    Add a new hobby or skill you want to cultivate.
                  </DialogDescription>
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
                              {CATEGORIES.map(cat => (
                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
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
                            <Textarea 
                              placeholder="Why do you want to learn this?" 
                              className="resize-none" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter className="pt-4">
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

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="border-0 shadow-md">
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredHobbies.map((hobby) => (
              <Card key={hobby.id} className="border-0 shadow-md flex flex-col hover:-translate-y-1 transition-transform duration-200">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-xl font-serif leading-tight">{hobby.name}</CardTitle>
                    <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 shrink-0 ml-2">
                      {hobby.category}
                    </Badge>
                  </div>
                  {hobby.description && (
                    <CardDescription className="line-clamp-2 mt-2">{hobby.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="mt-auto pb-4">
                  <div className="flex items-center gap-6 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      <Clock className="w-4 h-4 text-secondary" />
                      {hobby.totalHours} hrs total
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      {format(parseISO(hobby.createdAt), 'MMM yyyy')}
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-0 border-t border-border/50 bg-muted/20 px-6 py-3 flex justify-between mt-2">
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 -ml-2" onClick={() => handleDelete(hobby.id, hobby.name)} disabled={deleteHobby.isPending}>
                    <Trash2 className="w-4 h-4 mr-2" />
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
            <p className="text-muted-foreground mt-2 max-w-md">
              {searchQuery 
                ? "We couldn't find any hobbies matching your search." 
                : "Your tracker is empty. Add a hobby to begin your journey of cultivation."}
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
