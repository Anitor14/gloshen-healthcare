
import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Bell, 
  BellOff, 
  Heart, 
  Calendar, 
  MessageSquare, 
  Star, 
  Shield, 
  User, 
  Activity, 
  CreditCard,
  Clock,
  Pill,
  Stethoscope,
  FileText,
  AlertCircle,
  CheckCircle,
  Target,
  TrendingUp,
  Phone,
  Video
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const ClientNotifications = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: "appointment",
      title: "Upcoming Appointment Reminder",
      message: "Your appointment with Dr. Sarah Johnson is scheduled for tomorrow at 2:00 PM. Please arrive 15 minutes early.",
      time: "2 hours ago",
      read: false,
      priority: "high",
      icon: Calendar,
      action: "Confirm Appointment"
    },
    {
      id: 2,
      type: "health",
      title: "Medication Reminder",
      message: "Time to take your daily blood pressure medication (Lisinopril 10mg).",
      time: "30 minutes ago",
      read: false,
      priority: "high",
      icon: Pill,
      action: "Mark as Taken"
    },
    {
      id: 3,
      type: "provider",
      title: "Message from Your Care Team",
      message: "Dr. Johnson has sent you test results and recommendations. Please review when convenient.",
      time: "1 day ago",
      read: false,
      priority: "medium",
      icon: MessageSquare,
      action: "Read Message"
    },
    {
      id: 4,
      type: "tracking",
      title: "Health Goal Achievement",
      message: "Congratulations! You've reached your weekly step goal of 10,000 steps per day.",
      time: "2 days ago",
      read: true,
      priority: "low",
      icon: Target,
      action: "View Progress"
    },
    {
      id: 5,
      type: "insurance",
      title: "Insurance Claim Update",
      message: "Your recent claim for physical therapy sessions has been approved and processed.",
      time: "3 days ago",
      read: true,
      priority: "medium",
      icon: CreditCard,
      action: "View Details"
    },
    {
      id: 6,
      type: "appointment",
      title: "Annual Check-up Due",
      message: "It's time to schedule your annual physical examination. Book your appointment today.",
      time: "1 week ago",
      read: false,
      priority: "medium",
      icon: Stethoscope,
      action: "Schedule Now"
    },
    {
      id: 7,
      type: "health",
      title: "Vital Signs Update Required",
      message: "Please log your blood pressure and weight readings for this week.",
      time: "3 days ago",
      read: false,
      priority: "medium",
      icon: Activity,
      action: "Log Vitals"
    },
    {
      id: 8,
      type: "provider",
      title: "Telehealth Appointment Available",
      message: "Dr. Johnson has an opening for a telehealth consultation this Friday at 3 PM.",
      time: "5 days ago",
      read: true,
      priority: "low",
      icon: Video,
      action: "Book Session"
    }
  ]);

  const [healthMetrics, setHealthMetrics] = useState({
    appointmentsThisMonth: 3,
    medicationsTracked: 5,
    healthGoalsCompleted: 8,
    providerMessages: 12,
    vitalsLogged: 28
  });

  const markAsRead = (id: number) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true }
          : notification
      )
    );
    toast({
      title: "Notification marked as read",
      description: "The notification has been updated.",
    });
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
    toast({
      title: "All notifications marked as read",
      description: "Your notification list has been updated.",
    });
  };

  const getIcon = (type: string) => {
    const iconClass = "w-5 h-5";
    const iconStyle = { color: '#D4AF37' }; // GLOHSEN gold color
    
    switch (type) {
      case 'appointment':
        return <Calendar className={iconClass} style={iconStyle} />;
      case 'health':
        return <Heart className={iconClass} style={iconStyle} />;
      case 'provider':
        return <User className={iconClass} style={iconStyle} />;
      case 'tracking':
        return <Target className={iconClass} style={iconStyle} />;
      case 'insurance':
        return <CreditCard className={iconClass} style={iconStyle} />;
      default:
        return <Bell className={iconClass} style={iconStyle} />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': 
        return 'bg-gradient-to-r from-red-500 to-red-600 text-white border-0';
      case 'medium': 
        return 'bg-gradient-to-r from-[#D4AF37] to-yellow-500 text-black border-0';
      case 'low': 
        return 'bg-gradient-to-r from-gray-400 to-gray-500 text-white border-0';
      default: 
        return 'bg-gradient-to-r from-gray-400 to-gray-500 text-white border-0';
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <ErrorBoundary>
      <div className="min-h-screen max-h-screen overflow-y-auto bg-gradient-to-br from-gray-50 via-red-50 to-yellow-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto">
            <Card className="p-8 shadow-xl border-0 bg-white/90 backdrop-blur-sm dark:bg-gray-900/90">
              {/* Client Header */}
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-r from-black via-gray-900 to-black rounded-lg">
                    <Heart className="h-6 w-6 text-[#D4AF37]" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-black via-gray-800 to-[#D4AF37] bg-clip-text text-transparent">
                      Health Notifications
                    </h1>
                    <p className="text-gray-600 dark:text-gray-300 mt-1">
                      Stay connected with your healthcare journey and wellness goals
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="bg-gradient-to-r from-[#D4AF37] to-yellow-500 text-black px-4 py-2 rounded-lg font-medium">
                    {unreadCount} Unread
                  </div>
                  <Button 
                    onClick={markAllAsRead}
                    className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white border-0"
                  >
                    Mark All Read
                  </Button>
                </div>
              </div>

              {/* Health Dashboard Cards */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
                <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm">This Month</p>
                      <p className="text-2xl font-bold">{healthMetrics.appointmentsThisMonth}</p>
                      <p className="text-blue-100 text-sm">Appointments</p>
                    </div>
                    <Calendar className="w-8 h-8 text-blue-200" />
                  </div>
                </Card>
                
                <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm">Tracking</p>
                      <p className="text-2xl font-bold">{healthMetrics.medicationsTracked}</p>
                      <p className="text-green-100 text-sm">Medications</p>
                    </div>
                    <Pill className="w-8 h-8 text-green-200" />
                  </div>
                </Card>
                
                <Card className="bg-gradient-to-r from-[#D4AF37] to-yellow-500 text-black border-0 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-black/70 text-sm">Completed</p>
                      <p className="text-2xl font-bold">{healthMetrics.healthGoalsCompleted}</p>
                      <p className="text-black/70 text-sm">Health Goals</p>
                    </div>
                    <Target className="w-8 h-8 text-black/70" />
                  </div>
                </Card>
                
                <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm">Received</p>
                      <p className="text-2xl font-bold">{healthMetrics.providerMessages}</p>
                      <p className="text-purple-100 text-sm">Messages</p>
                    </div>
                    <MessageSquare className="w-8 h-8 text-purple-200" />
                  </div>
                </Card>
                
                <Card className="bg-gradient-to-r from-red-500 to-red-600 text-white border-0 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-red-100 text-sm">This Month</p>
                      <p className="text-2xl font-bold">{healthMetrics.vitalsLogged}</p>
                      <p className="text-red-100 text-sm">Vitals Logged</p>
                    </div>
                    <Activity className="w-8 h-8 text-red-200" />
                  </div>
                </Card>              </div>

              {/* Notification Tabs */}
              <Tabs defaultValue="all" className="w-full">
                <TabsList className="grid grid-cols-6 mb-6 bg-white dark:bg-gray-800 shadow-lg border border-[#D4AF37]/20">
                  <TabsTrigger 
                    value="all" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#D4AF37] data-[state=active]:to-yellow-500 data-[state=active]:text-black font-medium"
                  >
                    All ({notifications.length})
                  </TabsTrigger>
                  <TabsTrigger 
                    value="appointment" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#D4AF37] data-[state=active]:to-yellow-500 data-[state=active]:text-black font-medium"
                  >
                    Appointments
                  </TabsTrigger>
                  <TabsTrigger 
                    value="health" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#D4AF37] data-[state=active]:to-yellow-500 data-[state=active]:text-black font-medium"
                  >
                    Health & Meds
                  </TabsTrigger>
                  <TabsTrigger 
                    value="provider" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#D4AF37] data-[state=active]:to-yellow-500 data-[state=active]:text-black font-medium"
                  >
                    Provider Messages
                  </TabsTrigger>
                  <TabsTrigger 
                    value="tracking" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#D4AF37] data-[state=active]:to-yellow-500 data-[state=active]:text-black font-medium"
                  >
                    Health Goals
                  </TabsTrigger>
                  <TabsTrigger 
                    value="insurance" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#D4AF37] data-[state=active]:to-yellow-500 data-[state=active]:text-black font-medium"
                  >
                    Insurance
                  </TabsTrigger>
                </TabsList>

                {/* All Notifications Tab */}
                <TabsContent value="all" className="space-y-4">
                  {notifications.map((notification) => (
                    <Card 
                      key={notification.id} 
                      className={`p-6 cursor-pointer transition-all duration-300 hover:shadow-xl bg-white dark:bg-gray-800 shadow-lg border-0 hover:scale-[1.02] ${
                        !notification.read 
                          ? 'ring-2 ring-[#D4AF37] ring-opacity-50 bg-gradient-to-r from-[#D4AF37]/5 to-yellow-50 dark:from-[#D4AF37]/10 dark:to-gray-800' 
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4">
                          <div className="p-2 bg-gradient-to-r from-[#D4AF37] to-yellow-500 rounded-lg">
                            {getIcon(notification.type)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className={`font-semibold text-gray-900 dark:text-white ${!notification.read ? 'text-lg' : ''}`}>
                                {notification.title}
                              </h3>
                              <Badge className={getPriorityColor(notification.priority)}>
                                {notification.priority.toUpperCase()}
                              </Badge>
                              {!notification.read && (
                                <Badge className="bg-gradient-to-r from-red-500 to-red-600 text-white border-0">
                                  NEW
                                </Badge>
                              )}
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 mb-3 leading-relaxed">{notification.message}</p>
                            <div className="flex items-center justify-between">
                              <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center">
                                <Clock className="w-3 h-3 mr-1" />
                                {notification.time}
                              </p>
                              <div className="flex items-center space-x-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  className="border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black transition-all duration-200"
                                >
                                  {notification.action}
                                </Button>
                                {!notification.read && (
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => markAsRead(notification.id)}
                                    className="border-gray-300 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                  >
                                    Mark Read
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </TabsContent>

                {/* Filtered Tabs */}
                {['appointment', 'health', 'provider', 'tracking', 'insurance'].map(type => (
                  <TabsContent key={type} value={type} className="space-y-4">
                    {notifications.filter(n => n.type === type).length === 0 ? (
                      <Card className="p-8 text-center bg-white dark:bg-gray-800 shadow-lg border-0">
                        <div className="flex flex-col items-center space-y-4">
                          {getIcon(type)}
                          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                            No {type} notifications
                          </h3>
                          <p className="text-gray-600 dark:text-gray-400">
                            You're all caught up with your {type} updates.
                          </p>
                        </div>
                      </Card>
                    ) : (
                      notifications.filter(n => n.type === type).map((notification) => (
                        <Card 
                          key={notification.id} 
                          className={`p-6 cursor-pointer transition-all duration-300 hover:shadow-xl bg-white dark:bg-gray-800 shadow-lg border-0 hover:scale-[1.02] ${
                            !notification.read 
                              ? 'ring-2 ring-[#D4AF37] ring-opacity-50 bg-gradient-to-r from-[#D4AF37]/5 to-yellow-50 dark:from-[#D4AF37]/10 dark:to-gray-800' 
                              : ''
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-4">
                              <div className="p-2 bg-gradient-to-r from-[#D4AF37] to-yellow-500 rounded-lg">
                                {getIcon(notification.type)}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center space-x-3 mb-2">
                                  <h3 className={`font-semibold text-gray-900 dark:text-white ${!notification.read ? 'text-lg' : ''}`}>
                                    {notification.title}
                                  </h3>
                                  <Badge className={getPriorityColor(notification.priority)}>
                                    {notification.priority.toUpperCase()}
                                  </Badge>
                                  {!notification.read && (
                                    <Badge className="bg-gradient-to-r from-red-500 to-red-600 text-white border-0">
                                      NEW
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-gray-600 dark:text-gray-400 mb-3 leading-relaxed">{notification.message}</p>
                                <div className="flex items-center justify-between">
                                  <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {notification.time}
                                  </p>
                                  <div className="flex items-center space-x-2">
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      className="border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black transition-all duration-200"
                                    >
                                      {notification.action}
                                    </Button>
                                    {!notification.read && (
                                      <Button 
                                        variant="outline" 
                                        size="sm"
                                        onClick={() => markAsRead(notification.id)}
                                        className="border-gray-300 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                                      >
                                        Mark Read
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))
                    )}
                  </TabsContent>
                ))}
              </Tabs>
            </Card>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default ClientNotifications;
