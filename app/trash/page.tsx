"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { 
  Trash2, 
  CheckCircle2, 
  ArrowLeft, 
  Loader2, 
  Calendar,
  XCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { API_ENDPOINTS } from "@/lib/api";

interface DeletedTodo {
  id: number;
  heading: string;
  description: string;
  status: string;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function TrashPage() {
  const router = useRouter();
  const [deletedTodos, setDeletedTodos] = useState<DeletedTodo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRestoring, setIsRestoring] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  
  const hasFetchedInitially = useRef(false);
  
  const token = typeof window !== 'undefined' ? localStorage.getItem("authToken") : null;

  const fetchDeletedTodos = async () => {
    if (!token) return;
    
    try {
      const response = await fetch(API_ENDPOINTS.TODO_DELETED, {
        headers: { 
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      
      if (response.ok) {
        const result = await response.json();
        setDeletedTodos(result.data || []);
      } else if (response.status === 404) {
        setDeletedTodos([]);
      }
    } catch (error) {
      console.error("Error fetching deleted todos:", error);
      toast.error("Failed to load deleted tasks", {
        description: "Please try again later.",
      });
      setDeletedTodos([]);
    } finally {
      setIsLoading(false);
    }
  };

  const restoreTodo = async (todoId: number) => {
    if (!token) return;
    
    setIsRestoring(todoId);
    
    try {
      const response = await fetch(API_ENDPOINTS.TODO_RESTORE(todoId), {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      
      if (response.ok) {
        setDeletedTodos(prev => prev.filter(todo => todo.id !== todoId));
        toast.success("Task restored! ✨", {
          description: "Your task has been successfully restored to the dashboard.",
          duration: 3000,
        });
      } else {
        const error = await response.json();
        toast.error("Restore failed", {
          description: error.message || "Failed to restore task. Please try again.",
        });
      }
    } catch (error) {
      console.error("Network error restoring todo:", error);
      toast.error("Network error", {
        description: "Please check your connection and try again.",
      });
    } finally {
      setIsRestoring(null);
    }
  };

  const permanentDeleteTodo = async (todoId: number) => {
    if (!confirm("⚠️ This will PERMANENTLY delete this task. This action cannot be undone!")) {
      return;
    }
    
    if (!token) return;
    
    setIsDeleting(todoId);
    
    try {
      const response = await fetch(API_ENDPOINTS.TODO_PERMANENT(todoId), {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        setDeletedTodos(prev => prev.filter(todo => todo.id !== todoId));
        toast.success("Task permanently deleted 🗑️", {
          description: "The task has been removed from the trash permanently.",
          duration: 4000,
        });
      } else {
        toast.error("Delete failed", {
          description: "Failed to permanently delete the task.",
        });
      }
    } catch (error) {
      console.error("Error permanently deleting todo:", error);
      toast.error("Network error", {
        description: "Please check your connection and try again.",
      });
    } finally {
      setIsDeleting(null);
    }
  };

  useEffect(() => {
    if (!token) {
      router.push("/signup");
      return;
    }
    
    if (!hasFetchedInitially.current) {
      hasFetchedInitially.current = true;
      fetchDeletedTodos();
    }
  }, [token, router]);

  const handleBackToDashboard = () => {
    router.push("/dashboard");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading trash...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="container mx-auto px-4 py-4 md:py-8">
        {/* Header - Mobile Optimized */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 md:mb-8">
          <div className="flex items-center space-x-3 md:space-x-4">
            <Button 
              variant="outline" 
              onClick={handleBackToDashboard}
              className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm p-2 md:px-4 md:py-2"
              size="sm"
            >
              <ArrowLeft className="w-4 h-4 md:mr-2" />
              <span className="hidden md:inline">Back to Dashboard</span>
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Trash
              </h1>
              <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 mt-0.5 md:mt-1">
                Restore or permanently delete tasks
              </p>
            </div>
          </div>
          
          <div className="bg-gray-100 dark:bg-slate-800 px-3 py-1.5 md:px-4 md:py-2 rounded-full self-start sm:self-center">
            <span className="text-xs md:text-sm font-medium">
              {deletedTodos.length} {deletedTodos.length === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>

        {deletedTodos.length === 0 ? (
          <Card className="text-center py-8 md:py-12">
            <CardContent>
              <Trash2 className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 text-gray-400" />
              <CardTitle className="text-lg md:text-xl mb-2">Trash is empty</CardTitle>
              <CardDescription className="text-sm md:text-base">
                Tasks you soft-delete will appear here for restoration
              </CardDescription>
              <Button onClick={handleBackToDashboard} className="mt-4 md:mt-6">
                Go to Dashboard
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3 md:space-y-4">
            {deletedTodos.map((todo) => (
              <Card key={todo.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4 md:p-6">
                  {/* Mobile Layout - Stacked */}
                  <div className="flex flex-col space-y-3 md:space-y-0">
                    
                    {/* Top Section - Heading and Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base md:text-lg font-semibold text-gray-500 line-through">
                          {todo.heading}
                        </h3>
                        <span className="px-2 py-0.5 text-xs rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                          {todo.status}
                        </span>
                      </div>
                    </div>
                    
                    {/* Description */}
                    <p className="text-sm md:text-base text-gray-500 dark:text-gray-400 mt-1">
                      {todo.description}
                    </p>
                    
                    {/* Due Date */}
                    {todo.dueDate && (
                      <div className="flex items-center mt-1 text-xs md:text-sm text-gray-400">
                        <Calendar className="w-3 h-3 md:w-4 md:h-4 mr-1" />
                        Due: {format(new Date(todo.dueDate), "PPP")}
                      </div>
                    )}
                    
                    {/* Dates Row */}
                    <div className="flex flex-wrap gap-3 md:gap-4 mt-2 text-xs text-gray-400">
                      <span>Created: {format(new Date(todo.createdAt), "PPP")}</span>
                      <span>Updated: {format(new Date(todo.updatedAt), "PPP")}</span>
                    </div>
                    
                    {/* Action Buttons - Stacked on Mobile, Flex on Desktop */}
                    <div className="flex flex-col sm:flex-row gap-2 mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => restoreTodo(todo.id)}
                        disabled={isRestoring === todo.id}
                        className="border-green-500 text-green-600 hover:bg-green-50 dark:hover:bg-green-950 w-full sm:w-auto"
                      >
                        {isRestoring === todo.id ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                            Restoring...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4 mr-1" />
                            Restore
                          </>
                        )}
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => permanentDeleteTodo(todo.id)}
                        disabled={isDeleting === todo.id}
                        className="border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 w-full sm:w-auto"
                      >
                        {isDeleting === todo.id ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          <>
                            <Trash2 className="w-4 h-4 mr-1" />
                            Permanently Delete
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}