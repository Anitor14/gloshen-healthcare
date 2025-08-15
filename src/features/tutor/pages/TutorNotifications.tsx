import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Bell, BellOff, BookOpen, GraduationCap, Users, Plus, Trash2, Clock, MessageSquare, Star, BarChart3, User, Trophy, TrendingUp, Award } from "lucide-react";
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

const TutorNotifications = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  // Custom alerts for tutors
  const [customAlerts, setCustomAlerts] = useState([
    { id: 1, name: "Student Struggling Alert", enabled: true },
    { id: 2, name: "Course Completion Milestone", enabled: true },
    { id: 3, name: "Low Engagement Warning", enabled: false },
  ]);
  
  const [newAlertName, setNewAlertName] = useState("");
  
  // Predefined tutor alerts
  const [tutorAlerts, setTutorAlerts] = useState({
    wakeUpAlert: false,
    studentFeedback: true,
    courseAnalytics: true,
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
        title: "Tutor notification settings saved",
        description: "Your teaching notification preferences have been updated successfully.",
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

  const toggleTutorAlert = (key) => {
    setTutorAlerts(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };
  
  return (
    <ErrorBoundary>
      <div className="min-h-screen max-h-screen overflow-y-auto bg-gradient-to-br from-amber-50 via-yellow-50 to-red-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Card className="p-8 shadow-xl border-0 bg-white/90 backdrop-blur-sm dark:bg-gray-900/90">
            {/* Tutor Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-r from-amber-500 via-yellow-500 to-red-500 rounded-lg">
                  <GraduationCap className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-600 via-yellow-600 to-red-600 bg-clip-text text-transparent">
                    Tutor Notifications
                  </h1>
                  <p className="text-gray-600 dark:text-gray-300 mt-1">
                    Manage your teaching and student communication preferences
                  </p>
                </div>
              </div>
              <Button 
                variant="outline" 
                className="flex items-center gap-2 border-yellow-200 text-yellow-700 hover:bg-yellow-50 dark:border-yellow-800 dark:text-yellow-400 dark:hover:bg-yellow-900/20" 
                onClick={() => {
                  toast({
                    title: "All tutor notifications cleared",
                    description: "Your notification queue has been cleared.",
                  });
                }}
              >
                <BellOff size={16} /> 
                Clear All
              </Button>
            </div>
            
            <Tabs defaultValue="email" className="w-full">
              <TabsList className="grid grid-cols-4 mb-8 bg-gradient-to-r from-amber-50 to-red-50 dark:from-gray-800 dark:to-gray-700 sticky top-0 z-10">
                <TabsTrigger 
                  value="email" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:via-yellow-600 data-[state=active]:to-red-600 data-[state=active]:text-white"
                >
                  Email
                </TabsTrigger>
                <TabsTrigger 
                  value="push" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:via-yellow-600 data-[state=active]:to-red-600 data-[state=active]:text-white"
                >
                  Push Notifications
                </TabsTrigger>
                <TabsTrigger 
                  value="sms" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:via-yellow-600 data-[state=active]:to-red-600 data-[state=active]:text-white"
                >
                  SMS
                </TabsTrigger>
                <TabsTrigger 
                  value="custom" 
                  className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:via-yellow-600 data-[state=active]:to-red-600 data-[state=active]:text-white"
                >
                  <Star className="h-4 w-4 mr-2" />
                  Teaching Alerts
                </TabsTrigger>
              </TabsList>
              
              <div className="max-h-[70vh] overflow-y-auto pr-2">
              <TabsContent value="email" className="space-y-6">
                <div className="bg-gradient-to-r from-amber-50 to-red-50 dark:from-amber-900/20 dark:to-red-900/20 p-4 rounded-lg mb-6 border border-yellow-200 dark:border-yellow-800">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    Tutor email notifications will be sent to <strong>tutor@example.com</strong>
                  </p>
                </div>
                
                {/* Student Management Section */}
                <div className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <Users className="h-5 w-5 text-amber-600" />
                      <h3 className="font-semibold text-lg text-amber-900 dark:text-amber-100">Student Management</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="New Student Enrollments"
                        description="Notifications when students enroll in your courses"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Student Progress Updates"
                        description="Updates on student performance and milestone achievements"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Student Questions"
                        description="Direct questions and help requests from your students"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Assignment Submissions"
                        description="Notifications when students submit assignments for review"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Student Engagement Alerts"
                        description="Alerts when students show low engagement or struggle with content"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Course Analytics */}
                <div className="bg-gradient-to-r from-yellow-50 to-red-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <BarChart3 className="h-5 w-5 text-yellow-600" />
                      <h3 className="font-semibold text-lg text-yellow-900 dark:text-yellow-100">Course Analytics</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Course Performance Reports"
                        description="Weekly and monthly analytics on course performance and engagement"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Student Completion Rates"
                        description="Updates on course completion statistics and dropout rates"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Revenue & Earnings Updates"
                        description="Notifications about course earnings and payment processing"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Course Rating Changes"
                        description="Updates when your course ratings and reviews change"
                        defaultChecked={false}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Teaching Resources */}
                <div className="bg-gradient-to-r from-red-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <BookOpen className="h-5 w-5 text-red-600" />
                      <h3 className="font-semibold text-lg text-red-900 dark:text-red-100">Teaching Resources</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Content Library Updates"
                        description="New teaching materials and resources added to your library"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Platform Feature Updates"
                        description="New features and tools to enhance your teaching experience"
                        defaultChecked={false}
                      />
                      <NotificationSetting
                        title="Teaching Best Practices"
                        description="Tips and strategies from successful educators on the platform"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Collaboration Opportunities"
                        description="Invitations to collaborate with other tutors and educators"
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
                      description="Important security notifications for your tutor account"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Profile Updates"
                      description="Changes to your teaching credentials and account details"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Privacy Settings Changes"
                      description="Updates to your tutor profile privacy settings"
                      defaultChecked={true}
                    />
                  </div>
                </div>
              </TabsContent>
                
              <TabsContent value="push" className="space-y-6">
                <div className="bg-gradient-to-r from-yellow-50 to-red-50 dark:from-yellow-900/20 dark:to-red-900/20 p-4 rounded-lg mb-6 border border-yellow-200 dark:border-yellow-800">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    Push notifications will appear on your device for urgent teaching updates. Ensure notifications are enabled in your device settings.
                  </p>
                </div>
                
                <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-lg mb-4">Mobile Push Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Urgent Student Messages"
                      description="Critical messages requiring immediate tutor attention"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Live Session Reminders"
                      description="Reminders for upcoming live teaching sessions"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Assignment Deadlines"
                      description="Approaching deadlines for student assignments"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Student Support Requests"
                      description="Real-time support requests from struggling students"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Course Milestone Achievements"
                      description="When students reach important course milestones"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Teaching Platform Updates"
                      description="Important GLOHSEN platform updates for educators"
                      defaultChecked={true}
                    />
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-lg mb-4">Desktop Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Browser Notifications"
                      description="Allow desktop notifications while using the teaching platform"
                      defaultChecked={false}
                    />
                    <NotificationSetting
                      title="Teaching Tool Integration"
                      description="Integrate with your external teaching and course management tools"
                      defaultChecked={false}
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="sms" className="space-y-6">
                <div className="bg-gradient-to-r from-amber-50 to-red-50 dark:from-amber-900/20 dark:to-red-900/20 p-4 rounded-lg mb-6 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    SMS notifications will be sent to <strong>+234 800 123 4567</strong> for critical teaching updates. Standard message rates may apply.
                  </p>
                </div>
                
                <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="font-semibold text-lg mb-4">SMS Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Emergency Student Alerts"
                      description="Critical alerts about student safety or urgent support needs"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Live Session Confirmations"
                      description="Reminders for upcoming live teaching sessions and webinars"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Payment Notifications"
                      description="Course payment confirmations and earnings updates"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="High-Priority Student Messages"
                      description="Urgent messages from students requiring immediate response"
                      defaultChecked={false}
                    />
                    <NotificationSetting
                      title="Course Schedule Changes"
                      description="Last-minute changes to course schedules or assignments"
                      defaultChecked={true}
                    />
                  </div>
                </div>
              </TabsContent>

                {/* TEACHING ALERTS TAB */}
                <TabsContent value="custom" className="space-y-6">
                <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-red-50 dark:from-amber-900/20 dark:via-yellow-900/20 dark:to-red-900/20 p-4 rounded-lg mb-6 border border-yellow-500 dark:border-yellow-600">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    <Star className="h-4 w-4 inline mr-2 text-yellow-600" />
                    Create personalized teaching alerts tailored to your educational methods and student needs.
                  </p>
                </div>

                {/* Predefined Teaching Alerts */}
                <div className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <Clock className="h-5 w-5 text-amber-600" />
                      <h3 className="font-semibold text-lg text-amber-900 dark:text-amber-100">Teaching Alert Preferences</h3>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between py-3 border-b">
                        <div className="space-y-0.5">
                          <p className="font-medium">Wake-up Alert for Classes</p>
                          <p className="text-xs text-muted-foreground">Receive alerts to help you prepare for early morning classes</p>
                        </div>
                        <Switch 
                          checked={tutorAlerts.wakeUpAlert} 
                          onCheckedChange={() => toggleTutorAlert('wakeUpAlert')} 
                        />
                      </div>
                      
                      {/* Wake-up alert time/date settings */}
                      {tutorAlerts.wakeUpAlert && (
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
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 dark:bg-gray-700 dark:text-white"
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
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 dark:bg-gray-700 dark:text-white"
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
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 dark:bg-gray-700 dark:text-white"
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
                          <p className="font-medium">Student Feedback Notifications</p>
                          <p className="text-xs text-muted-foreground">Get notified when students provide feedback on your courses</p>
                        </div>
                        <Switch 
                          checked={tutorAlerts.studentFeedback} 
                          onCheckedChange={() => toggleTutorAlert('studentFeedback')} 
                        />
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <div className="space-y-0.5">
                          <p className="font-medium">Course Analytics Notifications</p>
                          <p className="text-xs text-muted-foreground">Receive weekly analytics reports on course performance</p>
                        </div>
                        <Switch 
                          checked={tutorAlerts.courseAnalytics} 
                          onCheckedChange={() => toggleTutorAlert('courseAnalytics')} 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom Alert Creation */}
                <div className="bg-gradient-to-r from-yellow-50 to-red-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <MessageSquare className="h-5 w-5 text-yellow-600" />
                      <h3 className="font-semibold text-lg text-yellow-900 dark:text-yellow-100">Create Custom Teaching Alerts</h3>
                    </div>
                    
                    <div className="flex gap-2 mb-6">
                      <Input
                        placeholder="Enter custom teaching alert name..."
                        value={newAlertName}
                        onChange={(e) => setNewAlertName(e.target.value)}
                        className="flex-1"
                        onKeyPress={(e) => e.key === 'Enter' && addCustomAlert()}
                      />
                      <Button 
                        onClick={addCustomAlert}
                        disabled={!newAlertName.trim()}
                        className="bg-gradient-to-r from-amber-600 via-yellow-600 to-red-600 hover:from-amber-700 hover:via-yellow-700 hover:to-red-700 text-white"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Alert
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-3">Your Custom Teaching Alerts</h4>
                      {customAlerts.map((alert) => (
                        <div key={alert.id} className="flex items-center justify-between p-3 bg-gradient-to-r from-amber-50 to-red-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border border-yellow-200 dark:border-yellow-800">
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
                          No custom teaching alerts created yet. Add your first custom alert above.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                </TabsContent>
              </div>
            </Tabs>
            
            <Separator className="my-8" />
            
            {/* Teaching Schedule Settings */}
            <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-red-50 dark:from-gray-800 dark:to-gray-700 p-6 rounded-lg mb-6">
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Bell className="h-5 w-5 text-amber-600" />
                Teaching Notification Schedule
              </h3>
              <p className="mb-4 text-sm text-gray-700 dark:text-gray-300">Configure when you want to receive teaching notifications:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Preferred Hours</p>
                  <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                    <option>Teaching Hours (8am - 6pm)</option>
                    <option>Extended Hours (6am - 9pm)</option>
                    <option>Anytime (for urgent student needs)</option>
                    <option>Office Hours Only</option>
                    <option>Custom Schedule</option>
                  </select>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Teaching Days</p>
                  <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                    <option>Weekdays only</option>
                    <option>All days (for student support)</option>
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
                className="bg-gradient-to-r from-amber-600 via-yellow-600 to-red-600 hover:from-amber-700 hover:via-yellow-700 hover:to-red-700 text-white px-6"
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Teaching Preferences"}
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
    </ErrorBoundary>
  );
};

export default TutorNotifications;
