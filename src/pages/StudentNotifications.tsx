import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Bell, BellOff, BookOpen, GraduationCap, Users, Plus, Trash2, Clock, MessageSquare, Star, BarChart3, GamepadIcon, Trophy, TrendingUp, Award } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const NotificationSetting = ({ title, description, defaultChecked = true }) => {
  const [enabled, setEnabled] = useState(defaultChecked);
  
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-none">
      <div className="space-y-0.5">
        <p className="font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={enabled} onCheckedChange={setEnabled} />
    </div>
  );
};

const StudentNotifications = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  // Custom alerts for students
  const [customAlerts, setCustomAlerts] = useState([
    { id: 1, name: "Study Reminder Alert", enabled: true },
    { id: 2, name: "Assignment Deadline Warning", enabled: true },
    { id: 3, name: "Low Performance Alert", enabled: false },
  ]);
  
  const [newAlertName, setNewAlertName] = useState("");
  
  // Predefined student alerts
  const [studentAlerts, setStudentAlerts] = useState({
    wakeUpAlert: false,
    studyReminders: true,
    progressTracking: true,
  });

  // Wake-up alert settings
  const [wakeUpSettings, setWakeUpSettings] = useState({
    time: "07:00",
    date: new Date().toISOString().split('T')[0], // Today's date
    repeat: "weekdays"
  });
  
  const handleSave = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      toast({
        title: "Student notification settings saved",
        description: "Your learning notification preferences have been updated successfully.",
      });
    }, 1000);
  };

  const addCustomAlert = () => {
    if (newAlertName.trim()) {
      setCustomAlerts([
        ...customAlerts,
        { id: Date.now(), name: newAlertName.trim(), enabled: true }
      ]);
      setNewAlertName("");
    }
  };

  const removeCustomAlert = (id) => {
    setCustomAlerts(customAlerts.filter(alert => alert.id !== id));
  };

  const toggleCustomAlert = (id) => {
    setCustomAlerts(customAlerts.map(alert => 
      alert.id === id ? { ...alert, enabled: !alert.enabled } : alert
    ));
  };

  const toggleStudentAlert = (key) => {
    setStudentAlerts(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  
  return (
    <ErrorBoundary>
      <div className="min-h-screen max-h-screen overflow-y-auto bg-gradient-to-br from-red-50 via-yellow-50 to-amber-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Card className="p-8 shadow-xl border-0 bg-white/90 backdrop-blur-sm dark:bg-gray-900/90">
            {/* Student Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-r from-red-500 via-red-600 to-amber-500 rounded-lg">
                  <GraduationCap className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 via-red-700 to-amber-600 bg-clip-text text-transparent">
                    Student Notifications
                  </h1>
                  <p className="text-gray-600 dark:text-gray-300 mt-1">
                    Manage your learning and course communication preferences
                  </p>
                </div>
              </div>
              <Button 
                variant="outline" 
                className="flex items-center gap-2 border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20" 
                onClick={() => {
                  toast({
                    title: "All student notifications cleared",
                    description: "Your notification queue has been cleared.",
                  });
                }}
              >
                <BellOff size={16} /> 
                Clear All
              </Button>
            </div>
            
            <Tabs defaultValue="email" className="w-full">
              <TabsList className="grid grid-cols-4 mb-8 bg-gradient-to-r from-red-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 sticky top-0 z-10">
                <TabsTrigger 
                  value="email" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-red-700 data-[state=active]:to-amber-600 data-[state=active]:text-white"
                >
                  Email
                </TabsTrigger>
                <TabsTrigger 
                  value="push" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-red-700 data-[state=active]:to-amber-600 data-[state=active]:text-white"
                >
                  Push Notifications
                </TabsTrigger>
                <TabsTrigger 
                  value="sms" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-red-700 data-[state=active]:to-amber-600 data-[state=active]:text-white"
                >
                  SMS
                </TabsTrigger>
                <TabsTrigger 
                  value="custom" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-red-700 data-[state=active]:to-amber-600 data-[state=active]:text-white"
                >
                  <Star className="h-4 w-4 mr-2" />
                  Learning Alerts
                </TabsTrigger>
              </TabsList>
              
              <div className="max-h-[70vh] overflow-y-auto pr-2">
              <TabsContent value="email" className="space-y-6">
                <div className="bg-gradient-to-r from-red-50 to-amber-50 dark:from-red-900/20 dark:to-amber-900/20 p-4 rounded-lg mb-6 border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-800 dark:text-red-200">
                    Student email notifications will be sent to <strong>student@example.com</strong>
                  </p>
                </div>
                
                {/* Lectures & Courses Section */}
                <div className="bg-gradient-to-r from-red-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <BookOpen className="h-5 w-5 text-red-600" />
                      <h3 className="font-semibold text-lg text-red-900 dark:text-red-100">Lectures & Courses</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="New Lecture Releases"
                        description="Notifications when new lectures are published in your enrolled courses"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Course Updates & Announcements"
                        description="Important updates and announcements from your instructors"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Live Session Reminders"
                        description="Reminders for upcoming live lectures and interactive sessions"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Course Material Downloads"
                        description="Notifications when new study materials and resources are added"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Enrollment Confirmations"
                        description="Confirmations for course enrollments and registration updates"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Learning Analytics */}
                <div className="bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <BarChart3 className="h-5 w-5 text-yellow-600" />
                      <h3 className="font-semibold text-lg text-yellow-900 dark:text-yellow-100">Learning Analytics</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Weekly Progress Reports"
                        description="Detailed analytics on your learning progress and course completion"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Performance Insights"
                        description="Personalized insights and recommendations to improve your learning"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Study Time Tracking"
                        description="Analytics on your study habits and time spent on different subjects"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Grade & Assessment Analytics"
                        description="Detailed breakdowns of your quiz and assignment performance"
                        defaultChecked={false}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Games & Interactive Learning */}
                <div className="bg-gradient-to-r from-amber-50 to-red-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <GamepadIcon className="h-5 w-5 text-amber-600" />
                      <h3 className="font-semibold text-lg text-amber-900 dark:text-amber-100">Games & Interactive Learning</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="New Game Releases"
                        description="Notifications about new educational games and interactive content"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Game Achievements & Badges"
                        description="Updates when you unlock achievements and earn learning badges"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Leaderboard Updates"
                        description="Your position changes in course and game leaderboards"
                        defaultChecked={false}
                      />
                      <NotificationSetting
                        title="Challenge Invitations"
                        description="Invitations to participate in learning challenges and competitions"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Game Progress Milestones"
                        description="Notifications when you reach important milestones in educational games"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Discussion & Community */}
                <div className="bg-gradient-to-r from-red-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <MessageSquare className="h-5 w-5 text-red-600" />
                      <h3 className="font-semibold text-lg text-red-900 dark:text-red-100">Discussion & Community</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Discussion Forum Activity"
                        description="Updates on discussions you're following and new replies to your posts"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Study Group Invitations"
                        description="Invitations to join study groups and collaborative learning sessions"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Peer Interaction Alerts"
                        description="When classmates interact with your posts or send you messages"
                        defaultChecked={false}
                      />
                      <NotificationSetting
                        title="Instructor Responses"
                        description="Direct responses from instructors to your questions and discussions"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Community Events"
                        description="Virtual study sessions, webinars, and community learning events"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Account & Security */}
                <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-lg mb-4">Account & Security</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Security Alerts"
                      description="Important security notifications for your student account"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Profile Updates"
                      description="Changes to your academic profile and account details"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Privacy Settings Changes"
                      description="Updates to your student profile privacy settings"
                      defaultChecked={true}
                    />
                  </div>
                </div>
              </TabsContent>
                
              <TabsContent value="push" className="space-y-6">
                <div className="bg-gradient-to-r from-yellow-50 to-red-50 dark:from-yellow-900/20 dark:to-red-900/20 p-4 rounded-lg mb-6 border border-yellow-200 dark:border-yellow-800">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    Push notifications will appear on your device for important learning updates. Ensure notifications are enabled in your device settings.
                  </p>
                </div>
                
                <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-lg mb-4">Mobile Push Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Assignment Due Reminders"
                      description="Critical reminders for upcoming assignment and quiz deadlines"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Live Session Alerts"
                      description="Real-time notifications for starting live lectures and sessions"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Grade Releases"
                      description="Immediate notifications when new grades are posted"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Course Announcements"
                      description="Urgent announcements from your instructors and course coordinators"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Study Reminders"
                      description="Personalized study reminders based on your schedule"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Learning Platform Updates"
                      description="Important GLOHSEN platform updates for students"
                      defaultChecked={true}
                    />
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-lg mb-4">Desktop Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Browser Notifications"
                      description="Allow desktop notifications while using the learning platform"
                      defaultChecked={false}
                    />
                    <NotificationSetting
                      title="Study Tool Integration"
                      description="Integrate with your external study tools and calendar apps"
                      defaultChecked={false}
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="sms" className="space-y-6">
                <div className="bg-gradient-to-r from-red-50 to-amber-50 dark:from-red-900/20 dark:to-amber-900/20 p-4 rounded-lg mb-6 border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-800 dark:text-red-200">
                    SMS notifications will be sent to <strong>+234 800 123 4567</strong> for critical learning updates. Standard message rates may apply.
                  </p>
                </div>
                
                <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-lg mb-4">SMS Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Emergency Academic Alerts"
                      description="Critical alerts about course cancellations or urgent academic matters"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Exam Schedule Confirmations"
                      description="Important reminders for exam dates and schedule changes"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Assignment Deadline Alerts"
                      description="Critical reminders for assignment submissions due within 24 hours"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Grade Release Notifications"
                      description="Immediate SMS when final grades are released"
                      defaultChecked={false}
                    />
                    <NotificationSetting
                      title="Course Registration Reminders"
                      description="Important deadlines for course registration and enrollment"
                      defaultChecked={true}
                    />
                  </div>
                </div>
              </TabsContent>

                {/* LEARNING ALERTS TAB */}
                <TabsContent value="custom" className="space-y-6">
                <div className="bg-gradient-to-r from-red-50 via-yellow-50 to-amber-50 dark:from-red-900/20 dark:via-yellow-900/20 dark:to-amber-900/20 p-4 rounded-lg mb-6 border border-yellow-500 dark:border-yellow-600">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    <Star className="h-4 w-4 inline mr-2 text-yellow-600" />
                    Create personalized learning alerts tailored to your study habits and academic goals.
                  </p>
                </div>

                {/* Predefined Student Alerts */}
                <div className="bg-gradient-to-r from-red-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <Clock className="h-5 w-5 text-red-600" />
                      <h3 className="font-semibold text-lg text-red-900 dark:text-red-100">Learning Alert Preferences</h3>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between py-3 border-b">
                        <div className="space-y-0.5">
                          <p className="font-medium">Wake-up Alert for Classes</p>
                          <p className="text-xs text-muted-foreground">Receive alerts to help you wake up for early morning classes</p>
                        </div>
                        <Switch 
                          checked={studentAlerts.wakeUpAlert} 
                          onCheckedChange={() => toggleStudentAlert('wakeUpAlert')} 
                        />
                      </div>
                      
                      {/* Wake-up alert time/date settings */}
                      {studentAlerts.wakeUpAlert && (
                        <div className="ml-4 mt-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Time
                              </label>
                              <input
                                type="time"
                                value={wakeUpSettings.time}
                                onChange={(e) =>
                                  setWakeUpSettings({
                                    ...wakeUpSettings,
                                    time: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Date
                              </label>
                              <input
                                type="date"
                                value={wakeUpSettings.date}
                                onChange={(e) =>
                                  setWakeUpSettings({
                                    ...wakeUpSettings,
                                    date: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Repeat
                              </label>
                              <select
                                value={wakeUpSettings.repeat}
                                onChange={(e) =>
                                  setWakeUpSettings({
                                    ...wakeUpSettings,
                                    repeat: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                              >
                                <option value="once">Once</option>
                                <option value="daily">Daily</option>
                                <option value="weekdays">Weekdays</option>
                                <option value="weekends">Weekends</option>
                              </select>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                            <Clock className="h-4 w-4" />
                            <span>
                              Next alert: {wakeUpSettings.date} at {wakeUpSettings.time}
                              {wakeUpSettings.repeat !== 'once' && ` (${wakeUpSettings.repeat})`}
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-between py-3 border-b">
                        <div className="space-y-0.5">
                          <p className="font-medium">Study Reminder Notifications</p>
                          <p className="text-xs text-muted-foreground">Personalized reminders based on your study schedule and goals</p>
                        </div>
                        <Switch 
                          checked={studentAlerts.studyReminders} 
                          onCheckedChange={() => toggleStudentAlert('studyReminders')} 
                        />
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <div className="space-y-0.5">
                          <p className="font-medium">Progress Tracking Notifications</p>
                          <p className="text-xs text-muted-foreground">Regular updates on your learning progress and achievements</p>
                        </div>
                        <Switch 
                          checked={studentAlerts.progressTracking} 
                          onCheckedChange={() => toggleStudentAlert('progressTracking')} 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom Alert Creation */}
                <div className="bg-gradient-to-r from-yellow-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <MessageSquare className="h-5 w-5 text-yellow-600" />
                      <h3 className="font-semibold text-lg text-yellow-900 dark:text-yellow-100">Create Custom Learning Alerts</h3>
                    </div>
                    
                    <div className="flex gap-2 mb-6">
                      <Input
                        placeholder="Enter custom learning alert name..."
                        value={newAlertName}
                        onChange={(e) => setNewAlertName(e.target.value)}
                        className="flex-1"
                        onKeyPress={(e) => e.key === 'Enter' && addCustomAlert()}
                      />
                      <Button 
                        onClick={addCustomAlert}
                        disabled={!newAlertName.trim()}
                        className="bg-gradient-to-r from-red-600 via-red-700 to-amber-600 hover:from-red-700 hover:via-red-800 hover:to-amber-700 text-white"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Alert
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-3">Your Custom Learning Alerts</h4>
                      {customAlerts.map((alert) => (
                        <div key={alert.id} className="flex items-center justify-between p-3 bg-gradient-to-r from-red-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border border-red-200 dark:border-red-800">
                          <div className="flex items-center gap-3">
                            <Switch 
                              checked={alert.enabled} 
                              onCheckedChange={() => toggleCustomAlert(alert.id)}
                            />
                            <span className="font-medium text-gray-900 dark:text-gray-100">{alert.name}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCustomAlert(alert.id)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-100 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      {customAlerts.length === 0 && (
                        <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                          No custom learning alerts created yet. Add your first custom alert above.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                </TabsContent>
              </div>
            </Tabs>
            
            <Separator className="my-8" />
            
            {/* Study Schedule Settings */}
            <div className="bg-gradient-to-r from-red-50 via-yellow-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 p-6 rounded-lg mb-6">
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Bell className="h-5 w-5 text-red-600" />
                Study Notification Schedule
              </h3>
              <p className="mb-4 text-sm text-gray-700 dark:text-gray-300">Configure when you want to receive learning notifications:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Preferred Hours</p>
                  <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                    <option>Study Hours (8am - 10pm)</option>
                    <option>Business Hours (9am - 5pm)</option>
                    <option>Anytime (for urgent deadlines)</option>
                    <option>Custom Schedule</option>
                  </select>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Study Days</p>
                  <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                    <option>Weekdays only</option>
                    <option>All days (for assignments)</option>
                    <option>Class schedule only</option>
                    <option>Custom schedule</option>
                  </select>
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-4">
              <Button 
                variant="outline" 
                className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Cancel
              </Button>
              <Button 
                className="bg-gradient-to-r from-red-600 via-red-700 to-amber-600 hover:from-red-700 hover:via-red-800 hover:to-amber-700 text-white px-6"
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Learning Preferences"}
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
    </ErrorBoundary>
  );
};

export default StudentNotifications;