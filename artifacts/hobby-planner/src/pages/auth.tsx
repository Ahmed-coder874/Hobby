import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useLogin, useSignup, useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Loader2, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

const authSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading: isUserLoading } = useGetMe();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const login = useLogin();
  const signup = useSignup();

  useEffect(() => {
    if (user) {
      setLocation("/dashboard");
    }
  }, [user, setLocation]);

  const loginForm = useForm<z.infer<typeof authSchema>>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<z.infer<typeof authSchema>>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: "", password: "" },
  });

  const onLogin = (data: z.infer<typeof authSchema>) => {
    login.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          toast({
            title: "Welcome back!",
            description: "You have successfully logged in.",
          });
        },
        onError: (err: any) => {
          toast({
            title: "Login failed",
            description: err?.message || "Invalid credentials",
            variant: "destructive",
          });
        },
      }
    );
  };

  const onSignup = (data: z.infer<typeof authSchema>) => {
    signup.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          toast({
            title: "Account created!",
            description: "Welcome to HobbyTracker.",
          });
        },
        onError: (err: any) => {
          toast({
            title: "Signup failed",
            description: err?.message || "Could not create account",
            variant: "destructive",
          });
        },
      }
    );
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) return null;

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      <div className="flex-1 flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-20 xl:px-24 bg-card/50 relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
          <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute top-1/2 -right-20 w-72 h-72 rounded-full bg-secondary/10 blur-3xl" />
        </div>
        
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <h1 className="text-3xl font-serif font-bold text-foreground">HobbyTracker</h1>
          </div>
          
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-foreground">
            Cultivate your skills.
          </h2>
          <p className="mt-2 text-lg text-muted-foreground">
            A focused journal for your personal growth journey.
          </p>

          <div className="mt-10">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Create Account</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="animate-in fade-in zoom-in-95 duration-300">
                <Card className="border-0 shadow-xl bg-card/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle>Welcome back</CardTitle>
                    <CardDescription>Enter your credentials to continue tracking.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...loginForm}>
                      <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                        <FormField
                          control={loginForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input placeholder="you@example.com" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={loginForm.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Password</FormLabel>
                              <FormControl>
                                <Input type="password" placeholder="••••••••" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button 
                          type="submit" 
                          className="w-full mt-6 gap-2" 
                          size="lg"
                          disabled={login.isPending}
                        >
                          {login.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sign In"}
                          {!login.isPending && <ArrowRight className="w-4 h-4" />}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="signup" className="animate-in fade-in zoom-in-95 duration-300">
                <Card className="border-0 shadow-xl bg-card/80 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle>Start your journey</CardTitle>
                    <CardDescription>Create an account to track your progress.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...signupForm}>
                      <form onSubmit={signupForm.handleSubmit(onSignup)} className="space-y-4">
                        <FormField
                          control={signupForm.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input placeholder="you@example.com" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={signupForm.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Password</FormLabel>
                              <FormControl>
                                <Input type="password" placeholder="••••••••" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button 
                          type="submit" 
                          className="w-full mt-6 gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90" 
                          size="lg"
                          disabled={signup.isPending}
                        >
                          {signup.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Create Account"}
                          {!signup.isPending && <Sparkles className="w-4 h-4" />}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
      
      {/* Decorative side panel */}
      <div className="hidden lg:block relative w-0 flex-1 bg-primary">
        <div className="absolute inset-0 h-full w-full object-cover bg-[url('https://images.unsplash.com/photo-1455849318743-b2233052fcff?q=80&w=2938&auto=format&fit=crop')] bg-cover bg-center mix-blend-overlay opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary to-primary/40" />
        <div className="absolute bottom-12 left-12 right-12 text-primary-foreground">
          <blockquote className="space-y-4">
            <p className="text-2xl font-serif italic leading-relaxed">
              "Every great achievement is but a series of small, consistent steps. The magic is in the recording."
            </p>
            <footer className="text-primary-foreground/80 font-medium">
              — The HobbyTracker Method
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
