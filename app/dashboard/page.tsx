"use client";
import { API_ENDPOINTS } from "@/lib/api";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { 
  LayoutDashboard, 
  CheckCircle2,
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
  AlertCircle,
  Filter,
  X,
  Menu,
  Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AddTodoModal } from "@/components/AddTodoModal";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
  Cell
} from "recharts";

interface Todo {
  id: number;
  heading: string;
  description: string;
  dueDate: string | null;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

const statusConfig = {
  PENDING: { label: "Pending", color: "#eab308", bgColor: "bg-yellow-50 dark:bg-yellow-950/20", textColor: "text-yellow-700 dark:text-yellow-300", borderColor: "border-yellow-200" },
  IN_PROGRESS: { label: "In Progress", color: "#3b82f6", bgColor: "bg-blue-50 dark:bg-blue-950/20", textColor: "text-blue-700 dark:text-blue-300", borderColor: "border-blue-200" },
  COMPLETED: { label: "Completed", color: "#22c55e", bgColor: "bg-green-50 dark:bg-green-950/20", textColor: "text-green-700 dark:text-green-300", borderColor: "border-green-200" },
  CANCELLED: { label: "Cancelled", color: "#ef4444", bgColor: "bg-red-50 dark:bg-red-950/20", textColor: "text-red-700 dark:text-red-300", borderColor: "border-red-200" }
};

export default function DashboardPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [isFetching, setIsFetching] = useState(false);
  const [updatingTodoId, setUpdatingTodoId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const hasFetchedInitially = useRef(false);

  const [token] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("authToken");
    }
    return null;
  });
  const [userName] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("userName") || "User";
    }
    return "User";
  });

  // Get real weekly activity data from todos
  const getWeeklyActivityData = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const weekData = days.map((day, index) => {
      // Calculate date for each day of the current week
      const targetDate = new Date(today);
      const dayDiff = today.getDay() - index;
      targetDate.setDate(today.getDate() - dayDiff);
      targetDate.setHours(0, 0, 0, 0);
      
      const nextDate = new Date(targetDate);
      nextDate.setDate(targetDate.getDate() + 1);
      
      // Filter tasks created on this day
      const completedTasks = todos.filter(todo => {
        const todoDate = new Date(todo.createdAt);
        return todo.status === "COMPLETED" && 
               todoDate >= targetDate && 
               todoDate < nextDate;
      }).length;
      
      const pendingTasks = todos.filter(todo => {
        const todoDate = new Date(todo.createdAt);
        return (todo.status === "PENDING" || todo.status === "IN_PROGRESS") && 
               todoDate >= targetDate && 
               todoDate < nextDate;
      }).length;
      
      return {
        name: day,
        completed: completedTasks,
        pending: pendingTasks,
      };
    });
    
    return weekData;
  };

  // Get real pie chart data from todos
  const getPieChartData = () => {
    const completed = todos.filter(t => t.status === "COMPLETED").length;
    const pending = todos.filter(t => t.status === "PENDING").length;
    const inProgress = todos.filter(t => t.status === "IN_PROGRESS").length;
    const cancelled = todos.filter(t => t.status === "CANCELLED").length;
    
    return [
      { name: "Completed", value: completed, color: "#22c55e" },
      { name: "Pending", value: pending, color: "#eab308" },
      { name: "In Progress", value: inProgress, color: "#3b82f6" },
      { name: "Cancelled", value: cancelled, color: "#ef4444" },
    ].filter(d => d.value > 0);
  };

  const fetchTodos = async () => {
    if (!token) return;
    
    setIsFetching(true);
    
    try {
      const response = await fetch(API_ENDPOINTS.TODOS, {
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
  
  const updateTodoStatus = async (todoId: number, newStatus: Todo["status"]) => {
    if (!token) return;
    
    setUpdatingTodoId(todoId);
    
    try {
      const response = await fetch(API_ENDPOINTS.TODO_STATUS(todoId, newStatus), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        await fetchTodos();
        toast.success(`Task marked as ${newStatus.toLowerCase().replace('_', ' ')}`);
      } else {
        toast.error("Failed to update status");
      }
    } catch (error) {
      console.error("Network error updating todo:", error);
      toast.error("Network error");
    } finally {
      setUpdatingTodoId(null);
    }
  };
  
  const deleteTodo = async (todoId: number, todoHeading: string) => {
    if (!token) return;
    
    toast("Move to Trash?", {
      description: `"${todoHeading}" will be moved to trash. You can restore it later.`,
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
      const response = await fetch(API_ENDPOINTS.TODO_BY_ID(todoId), {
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
      } else {
        toast.error("Failed to move task to trash");
      }
    } catch (error) {
      console.error("Network error deleting todo:", error);
      toast.error("Network error");
    }
  };
  
  const filteredAndSearchedTodos = todos
    .filter(todo => {
      const matchesSearch = todo.heading.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           todo.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "ALL" || todo.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "oldest":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case "dueDate":
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case "status":
          return a.status.localeCompare(b.status);
        default:
          return 0;
      }
    });
  
  const stats = {
    totalTasks: todos.length,
    completedTasks: todos.filter(t => t.status === "COMPLETED").length,
    inProgressTasks: todos.filter(t => t.status === "IN_PROGRESS").length,
    pendingTasks: todos.filter(t => t.status === "PENDING").length,
    cancelledTasks: todos.filter(t => t.status === "CANCELLED").length,
    completionRate: todos.length > 0 ? Math.round((todos.filter(t => t.status === "COMPLETED").length / todos.length) * 100) : 0,
  };
  
  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userName");
    router.push("/login");
  };
  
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
  
  const weeklyData = getWeeklyActivityData();
  const pieData = getPieChartData();
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 md:py-4">
          {/* Mobile Layout */}
          <div className="flex items-center justify-between lg:hidden">
            <div className="flex items-center space-x-2">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-1.5 rounded-xl">
                <LayoutDashboard className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                TaskMaster
              </h1>
            </div>
            
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => router.push("/settings")}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Settings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                    <Menu className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[280px] sm:w-[350px]">
                  <SheetHeader>
                    <SheetTitle className="text-left">Menu</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 flex flex-col space-y-4">
                    <div className="flex items-center space-x-3 pb-4 border-b">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-gray-100">{userName}</p>
                        <p className="text-xs text-gray-500">User</p>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      className="justify-start"
                      onClick={() => {
                        router.push("/trash");
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Trash
                    </Button>
                    <Button 
                      variant="ghost" 
                      className="justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => {
                        handleLogout();
                        setMobileMenuOpen(false);
                      }}
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Desktop Layout */}
          <div className="hidden lg:flex items-center justify-between">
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
                  placeholder="Search by title or description..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-8 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2"
                  >
                    <X className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button className="relative">
                <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <button 
                onClick={() => router.push("/settings")}
                className="relative"
              >
                <Settings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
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

      <div className="container mx-auto px-4 py-4 md:py-8">
        {/* Welcome Section with Stats */}
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Welcome back, {userName}! 👋
              </h2>
              <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1 md:mt-2">
                Here is your productivity overview
              </p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/50 dark:bg-slate-800/50 rounded-full backdrop-blur-sm self-start">
              <Award className="w-4 h-4 text-yellow-500" />
              <span className="text-sm font-medium">{stats.completionRate}% Complete</span>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4 mb-6 md:mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:shadow-xl transition-all duration-300 border-0">
            <CardContent className="p-3 md:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-xs md:text-sm opacity-90">Total Tasks</p>
                  <p className="text-2xl md:text-3xl font-bold mt-1">{stats.totalTasks}</p>
                </div>
                <div className="w-8 h-8 md:w-10 md:h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <LayoutDashboard className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white hover:shadow-xl transition-all duration-300 border-0">
            <CardContent className="p-3 md:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-yellow-100 text-xs md:text-sm opacity-90">Pending</p>
                  <p className="text-2xl md:text-3xl font-bold mt-1">{stats.pendingTasks}</p>
                </div>
                <div className="w-8 h-8 md:w-10 md:h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500 to-cyan-600 text-white hover:shadow-xl transition-all duration-300 border-0">
            <CardContent className="p-3 md:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-xs md:text-sm opacity-90">In Progress</p>
                  <p className="text-2xl md:text-3xl font-bold mt-1">{stats.inProgressTasks}</p>
                </div>
                <div className="w-8 h-8 md:w-10 md:h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <PlayCircle className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white hover:shadow-xl transition-all duration-300 border-0">
            <CardContent className="p-3 md:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-xs md:text-sm opacity-90">Completed</p>
                  <p className="text-2xl md:text-3xl font-bold mt-1">{stats.completedTasks}</p>
                </div>
                <div className="w-8 h-8 md:w-10 md:h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <Trophy className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white hover:shadow-xl transition-all duration-300 border-0 col-span-2 lg:col-span-1">
            <CardContent className="p-3 md:p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-100 text-xs md:text-sm opacity-90">Cancelled</p>
                  <p className="text-2xl md:text-3xl font-bold mt-1">{stats.cancelledTasks}</p>
                </div>
                <div className="w-8 h-8 md:w-10 md:h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <XCircle className="w-4 h-4 md:w-5 md:h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section - Now with REAL data */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-6 md:mb-8">
          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg md:text-xl">Weekly Activity</CardTitle>
              <CardDescription>Tasks created this week (completed vs pending/in-progress)</CardDescription>
            </CardHeader>
            <CardContent>
              {weeklyData.some(day => day.completed > 0 || day.pending > 0) ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="completed" fill="#22c55e" radius={[4, 4, 0, 0]} name="Completed" />
                    <Bar dataKey="pending" fill="#eab308" radius={[4, 4, 0, 0]} name="Pending/In Progress" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[280px] flex items-center justify-center">
                  <p className="text-gray-500">No tasks created this week</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg md:text-xl">Task Distribution</CardTitle>
              <CardDescription>Overview by task status</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[280px] flex items-center justify-center">
                  <p className="text-gray-500">No tasks to display</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter Bar */}
        <div className="mb-6 flex flex-col gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input 
              placeholder="Search tasks..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm"
            />
          </div>
          
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="flex-1 bg-white/50 dark:bg-slate-800/50">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="flex-1 bg-white/50 dark:bg-slate-800/50">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="dueDate">Due Date</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>

            <Button 
              onClick={() => setIsAddModalOpen(true)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-lg transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline ml-2">Add Task</span>
            </Button>
          </div>
        </div>

        {/* Tasks Section */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="p-4 md:p-6 pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg md:text-xl">Your Tasks</CardTitle>
                <CardDescription className="text-xs md:text-sm">
                  {filteredAndSearchedTodos.length === 0 
                    ? searchTerm || statusFilter !== "ALL"
                      ? "No tasks match your filters"
                      : "No tasks yet. Click 'Add Task' to create your first task!"
                    : `Showing ${filteredAndSearchedTodos.length} task(s)`}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 md:p-6 pt-0">
            {isFetching && todos.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">Loading your tasks...</span>
              </div>
            ) : filteredAndSearchedTodos.length === 0 ? (
              <div className="text-center py-12">
                {searchTerm || statusFilter !== "ALL" ? (
                  <>
                    <p className="text-gray-500 dark:text-gray-400">
                      No tasks match your search or filters
                    </p>
                    <Button 
                      variant="link" 
                      onClick={() => {
                        setSearchTerm("");
                        setStatusFilter("ALL");
                      }}
                      className="mt-2"
                    >
                      Clear filters
                    </Button>
                  </>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                      <PlusCircle className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500 dark:text-gray-400">
                      No tasks yet. Click Add Task to create your first task!
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 md:space-y-4">
                {filteredAndSearchedTodos.map((task) => {
                  const statusInfo = statusConfig[task.status];
                  
                  return (
                    <div
                      key={task.id}
                      className={`p-3 md:p-4 bg-white dark:bg-slate-800/50 rounded-xl border ${statusInfo.borderColor} hover:shadow-md transition-all duration-300`}
                    >
                      <div className="flex flex-col space-y-3">
                        <div className="flex items-center justify-between">
                          <select
                            value={task.status}
                            onChange={(e) => updateTodoStatus(task.id, e.target.value as Todo["status"])}
                            disabled={updatingTodoId === task.id}
                            className={`px-2 py-1 text-xs md:text-sm rounded-full border-0 font-medium cursor-pointer ${statusInfo.bgColor} ${statusInfo.textColor}`}
                          >
                            <option value="PENDING">Pending</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                          
                          <div className="flex items-center space-x-2">
                            {updatingTodoId === task.id && (
                              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteTodo(task.id, task.heading)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 md:p-2"
                              title="Move to Trash"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        
                        <div className="flex-1">
                          <p className={`font-semibold text-sm md:text-base ${task.status === "COMPLETED" || task.status === "CANCELLED" ? 'line-through text-gray-500' : 'text-gray-900 dark:text-gray-100'}`}>
                            {task.heading}
                          </p>
                          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-1">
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
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Motivation Quote */}
        <div className="mt-6 md:mt-8 text-center">
          <Card className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-0 shadow-xl">
            <CardContent className="p-4 md:p-6">
              <Star className="w-6 h-6 md:w-8 md:h-8 mx-auto mb-2 md:mb-4 text-yellow-300" />
              <p className="text-sm md:text-lg italic px-2">
                The secret of getting ahead is getting started. Keep smashing your goals!
              </p>
              <p className="mt-2 text-blue-100 text-xs md:text-sm">- Mark Twain</p>
            </CardContent>
          </Card>
        </div>
      </div>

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