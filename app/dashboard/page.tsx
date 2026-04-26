"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { 
  LayoutDashboard, 
  CheckCircle2, 
  Clock, 
  LogOut,
  User,
  Settings,
  Bell,
  Search,
  PlusCircle,
  Star,
  Trophy,
  Flame,
  Trash2,
  Calendar,
  Loader2,
  PlayCircle,
  XCircle,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AddTodoModal } from "@/components/AddTodoModal";
import { format } from "date-fns";

// Todo type matching your backend response
interface Todo {
  id: number;
  heading: string;
  description: string;
  dueDate: string | null;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

// Status configuration for UI
const statusConfig = {
  PENDING: { label: "Pending", color: "bg-yellow-500", icon: AlertCircle, textColor: "text-yellow-700 dark:text-yellow-300", bgColor: "bg-yellow-50 dark:bg-yellow-950/20" },
  IN_PROGRESS: { label: "In Progress", color: "bg-blue-500", icon: PlayCircle, textColor: "text-blue-700 dark:text-blue-300", bgColor: "bg-blue-50 dark:bg-blue-950/20" },
  COMPLETED: { label: "Completed", color: "bg-green-500", icon: CheckCircle2, textColor: "text-green-700 dark:text-green-300", bgColor: "bg-green-50 dark:bg-green-950/20" },
  CANCELLED: { label: "Cancelled", color: "bg-red-500", icon: XCircle, textColor: "text-red-700 dark:text-red-300", bgColor: "bg-red-50 dark:bg-red-950/20" }
};

export default function DashboardPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFetching, setIsFetching] = useState(false);
  const [updatingTodoId, setUpdatingTodoId] = useState<number | null>(null);
  
  const hasFetchedInitially = useRef(false);
  
  const token = typeof window !== 'undefined' ? localStorage.getItem("authToken") : null;
  const userName = typeof window !== 'undefined' ? localStorage.getItem("userName") || "User" : "User";
  
  // Fetch all todos for the logged-in user
  const fetchTodos = async () => {
    if (!token) return;
    
    setIsFetching(true);
    
    try {
      const response = await fetch("https://todo-app-backend-xaey.onrender.com/api/v1/todos", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const result = await response.json();
        const todosData = result.data || [];
        setTodos(todosData);
        console.log("Fetched todos:", todosData);
      } else {
        setTodos([]);
      }
    } catch (error) {
      console.error("Network error fetching todos:", error);
      setTodos([]);
    } finally {
      setIsFetching(false);
    }
  };
  
  // Update todo status
  const updateTodoStatus = async (todoId: number, newStatus: Todo["status"]) => {
    if (!token) return;
    
    setUpdatingTodoId(todoId);
    
    try {
      const response = await fetch(`https://todo-app-backend-xaey.onrender.com/api/v1/todos/${todoId}/status?status=${newStatus}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        await fetchTodos(); // Refresh the list
      } else {
        console.error("Failed to update todo status");
      }
    } catch (error) {
      console.error("Network error updating todo:", error);
    } finally {
      setUpdatingTodoId(null);
    }
  };
  
  // Soft delete todo
  const deleteTodo = async (todoId: number, todoHeading: string) => {
  if (!token) return;
  
  // Show toast with undo button
  toast("Move to Trash?", {
    description: `"${todoHeading}" will be moved to trash.`,
    action: {
      label: "Cancel",
      onClick: () => {
        toast.success("Cancelled", {
          description: "Task was not moved to trash.",
        });
      },
    },
    duration: 5000,
  });
  
  try {
    const response = await fetch(`https://todo-app-backend-xaey.onrender.com/api/v1/todos/${todoId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    
    if (response.ok) {
      await fetchTodos();
      toast.success("Task moved to trash 🗑️", {
        description: "You can restore it from the trash page.",
      });
    }
  } catch (error) {
    toast.error("Error", {
      description: "Failed to move task to trash.",
    });
  }
};
  
  // Calculate stats from todos
  const stats = {
    totalTasks: todos.length,
    completedTasks: todos.filter(t => t.status === "COMPLETED").length,
    inProgressTasks: todos.filter(t => t.status === "IN_PROGRESS").length,
    pendingTasks: todos.filter(t => t.status === "PENDING").length,
    cancelledTasks: todos.filter(t => t.status === "CANCELLED").length,
    streak: 7,
  };
  
  // Filter todos based on search
  const filteredTodos = todos.filter(todo => 
    todo.heading.toLowerCase().includes(searchTerm.toLowerCase()) ||
    todo.description.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Get recent tasks (last 5 by creation date)
  const recentTasks = [...filteredTodos]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
  
  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userName");
    router.push("/signup");
  };
  
  // Effect for initial load - only runs once
  useEffect(() => {
    if (!token) {
      router.push("/signup");
      return;
    }
    
    if (!hasFetchedInitially.current) {
      hasFetchedInitially.current = true;
      fetchTodos();
    }
    
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [token, router]);
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600 mx-auto"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
              <Flame className="w-8 h-8 text-indigo-600 animate-pulse" />
            </div>
          </div>
          <h2 className="mt-8 text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Loading your dashboard
          </h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Getting your tasks ready...
          </p>
        </div>
      </div>
    );
  }
  
  if (!token) {
    return null;
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2 rounded-xl">
                <LayoutDashboard className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                TaskMaster
              </h1>
            </div>
            
            <div className="flex-1 max-w-md mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input 
                  placeholder="Search tasks..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm"
                />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button className="relative">
                <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <button className="relative">
                <Settings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
              
              {/* Trash Button */}
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => router.push("/trash")}
                className="text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Trash
              </Button>
              
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {userName}
                </span>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={handleLogout}
                className="text-gray-600 dark:text-gray-400"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Welcome back, {userName}! 👋
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Here is what is happening with your tasks today.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white transform hover:scale-105 transition-transform duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm">Total</p>
                  <p className="text-2xl font-bold mt-2">{stats.totalTasks}</p>
                </div>
                <LayoutDashboard className="w-10 h-10 text-blue-200 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white transform hover:scale-105 transition-transform duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-yellow-100 text-sm">Pending</p>
                  <p className="text-2xl font-bold mt-2">{stats.pendingTasks}</p>
                </div>
                <AlertCircle className="w-10 h-10 text-yellow-200 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500 to-cyan-600 text-white transform hover:scale-105 transition-transform duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm">In Progress</p>
                  <p className="text-2xl font-bold mt-2">{stats.inProgressTasks}</p>
                </div>
                <PlayCircle className="w-10 h-10 text-blue-200 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white transform hover:scale-105 transition-transform duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm">Completed</p>
                  <p className="text-2xl font-bold mt-2">{stats.completedTasks}</p>
                </div>
                <Trophy className="w-10 h-10 text-green-200 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white transform hover:scale-105 transition-transform duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-100 text-sm">Cancelled</p>
                  <p className="text-2xl font-bold mt-2">{stats.cancelledTasks}</p>
                </div>
                <XCircle className="w-10 h-10 text-red-200 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tasks Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Your Tasks</CardTitle>
                <CardDescription>
                  {filteredTodos.length === 0 
                    ? "No tasks yet. Click 'Add Task' to create your first task!"
                    : `Showing ${filteredTodos.length} task(s)`}
                </CardDescription>
              </div>
              <div className="flex items-center space-x-3">
                <Button 
                  variant="outline"
                  onClick={() => router.push("/trash")}
                  className="border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Trash
                </Button>
                <Button 
                  onClick={() => setIsAddModalOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                >
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Add Task
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isFetching && todos.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">Loading your tasks...</span>
              </div>
            ) : filteredTodos.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">
                  {searchTerm 
                    ? "No tasks match your search" 
                    : "No tasks yet. Click 'Add Task' to create your first task!"}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTodos.map((task) => {
                  const StatusIcon = statusConfig[task.status].icon;
                  const statusInfo = statusConfig[task.status];
                  
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-800 rounded-lg hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center space-x-4 flex-1">
                        <select
                          value={task.status}
                          onChange={(e) => updateTodoStatus(task.id, e.target.value as Todo["status"])}
                          disabled={updatingTodoId === task.id}
                          className={`px-3 py-1 text-sm rounded-full border-0 font-medium cursor-pointer ${statusInfo.bgColor} ${statusInfo.textColor}`}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                        
                        <div className="flex-1">
                          <p className={`font-medium ${task.status === "COMPLETED" || task.status === "CANCELLED" ? 'line-through text-gray-500' : 'text-gray-900 dark:text-gray-100'}`}>
                            {task.heading}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {task.description}
                          </p>
                          {task.dueDate && (
                            <div className="flex items-center mt-2 text-xs text-gray-400">
                              <Calendar className="w-3 h-3 mr-1" />
                              Due: {format(new Date(task.dueDate), "PPP")}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {updatingTodoId === task.id && (
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteTodo(task.id, task.heading)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          title="Move to Trash"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Motivation Quote */}
        <div className="mt-8 text-center">
          <Card className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
            <CardContent className="pt-6">
              <Star className="w-8 h-8 mx-auto mb-4 text-yellow-300" />
              <p className="text-lg italic">
                The secret of getting ahead is getting started. Keep smashing your goals!
              </p>
              <p className="mt-2 text-blue-100">- Mark Twain</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Todo Modal */}
      <AddTodoModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          fetchTodos();
        }}
      />
    </div>
  );
}