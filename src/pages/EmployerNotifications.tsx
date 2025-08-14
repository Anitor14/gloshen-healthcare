import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Bell, BellOff, Briefcase, Building, Users, Plus, Trash2, Clock, MessageSquare, Star, BarChart3, TrendingUp, Award, Target } from "lucide-react";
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

const EmployerNotifications = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  // Custom alerts for employers
  const [customAlerts, setCustomAlerts] = useState([
    { id: 1, name: "High GLOHSEN Score Candidates", enabled: true },
    { id: 2, name: "Application Volume Alert", enabled: true },
    { id: 3, name: "Position Filling Reminder", enabled: false },
  ]);
  
  const [newAlertName, setNewAlertName] = useState("");
  
  // Predefined employer alerts
  const [employerAlerts, setEmployerAlerts] = useState({
    wakeUpAlert: false,
    candidateFeedback: true,
    hiringAnalytics: true,
  });

  // Wake-up alert settings
  const [wakeUpSettings, setWakeUpSettings] = useState({
    time: "08:00",
    date: new Date().toISOString().split('T')[0], // Today's date
    repeat: "weekdays"
  });
  
  const handleSave = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      toast({
        title: "Employer notification settings saved",
        description: "Your recruitment notification preferences have been updated successfully.",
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

  const toggleEmployerAlert = (key) => {
    setEmployerAlerts(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  
  return (
    <ErrorBoundary>
      <div className="min-h-screen max-h-screen overflow-y-auto bg-gradient-to-br from-red-50 via-amber-50 to-yellow-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Card className="p-8 shadow-xl border-0 bg-white/90 backdrop-blur-sm dark:bg-gray-900/90">
              {/* Employer Header */}
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-r from-red-500 via-amber-500 to-yellow-500 rounded-lg">
                    <Building className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 via-amber-600 to-yellow-600 bg-clip-text text-transparent">
                      Employer Notifications
                    </h1>
                    <p className="text-gray-600 dark:text-gray-300 mt-1">
                      Manage your recruitment and hiring communication preferences
                    </p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="flex items-center gap-2 border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/20" 
                  onClick={() => {
                    toast({
                      title: "All employer notifications cleared",
                      description: "Your notification queue has been cleared.",
                    });
                  }}
                >
                  <BellOff size={16} /> 
                  Clear All
                </Button>
              </div>
              
              <Tabs defaultValue="email" className="w-full">
                <TabsList className="grid grid-cols-4 mb-8 bg-gradient-to-r from-red-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 sticky top-0 z-10">
                  <TabsTrigger 
                    value="email" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-amber-600 data-[state=active]:to-yellow-600 data-[state=active]:text-white"
                  >
                    Email
                  </TabsTrigger>
                  <TabsTrigger 
                    value="push" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-amber-600 data-[state=active]:to-yellow-600 data-[state=active]:text-white"
                  >
                    Push Notifications
                  </TabsTrigger>
                  <TabsTrigger 
                    value="sms" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-amber-600 data-[state=active]:to-yellow-600 data-[state=active]:text-white"
                  >
                    SMS
                  </TabsTrigger>
                  <TabsTrigger 
                    value="custom" 
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-red-600 data-[state=active]:via-amber-600 data-[state=active]:to-yellow-600 data-[state=active]:text-white"
                  >
                    <Star className="h-4 w-4 mr-2" />
                    Hiring Alerts
                  </TabsTrigger>
                </TabsList>
                
                <div className="max-h-[70vh] overflow-y-auto pr-2">
                <TabsContent value="email" className="space-y-6">
                  <div className="bg-gradient-to-r from-red-50 to-yellow-50 dark:from-red-900/20 dark:to-yellow-900/20 p-4 rounded-lg mb-6 border border-amber-200 dark:border-amber-800">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      Employer email notifications will be sent to <strong>employer@example.com</strong>
                    </p>
                  </div>
                  
                  {/* Job Vacancies & Applications Section */}
                  <div className="bg-gradient-to-r from-red-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <Briefcase className="h-5 w-5 text-red-600" />
                        <h3 className="font-semibold text-lg text-red-900 dark:text-red-100">Job Vacancies & Applications</h3>
                      </div>
                      <div className="space-y-1">
                        <NotificationSetting
                          title="New Job Applications"
                          description="Immediate notifications when candidates apply for your positions"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Application Status Updates"
                          description="Updates on candidate application progress and status changes"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Vacancy Expiration Reminders"
                          description="Alerts when job postings are about to expire or need renewal"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Application Volume Alerts"
                          description="Notifications about high or low application volumes for positions"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Position Filling Recommendations"
                          description="AI-powered suggestions for improving job posting performance"
                          defaultChecked={true}
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Staff Analytics */}
                  <div className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <BarChart3 className="h-5 w-5 text-amber-600" />
                        <h3 className="font-semibold text-lg text-amber-900 dark:text-amber-100">Staff Analytics</h3>
                      </div>
                      <div className="space-y-1">
                        <NotificationSetting
                          title="Hiring Performance Reports"
                          description="Weekly and monthly analytics on your recruitment performance"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Staff Retention Analytics"
                          description="Reports on employee retention rates and turnover analysis"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Department Staffing Insights"
                          description="Analytics on staffing levels across different departments"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Cost-per-Hire Analysis"
                          description="Financial analytics on recruitment costs and ROI"
                          defaultChecked={false}
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Employer Criteria & Feedback */}
                  <div className="bg-gradient-to-r from-yellow-50 to-red-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <Target className="h-5 w-5 text-yellow-600" />
                        <h3 className="font-semibold text-lg text-yellow-900 dark:text-yellow-100">Employer Criteria & Feedback</h3>
                      </div>
                      <div className="space-y-1">
                        <NotificationSetting
                          title="Employer Criteria Score Updates"
                          description="Changes to your employer attractiveness and criteria ratings"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Candidate Feedback on Positions"
                          description="Feedback from candidates about your job postings and interview process"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Interview Experience Reviews"
                          description="Reviews and ratings from candidates about their interview experience"
                          defaultChecked={false}
                        />
                        <NotificationSetting
                          title="Employer Brand Analytics"
                          description="Insights on your employer brand perception and market position"
                          defaultChecked={true}
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* High GLOHSEN Score Professionals */}
                  <div className="bg-gradient-to-r from-red-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <Award className="h-5 w-5 text-red-600" />
                        <h3 className="font-semibold text-lg text-red-900 dark:text-red-100">High GLOHSEN Score Professionals</h3>
                      </div>
                      <div className="space-y-1">
                        <NotificationSetting
                          title="Top-Tier Candidate Alerts"
                          description="Notifications when professionals with GLOHSEN scores 85+ become available"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Specialized Skill Matches"
                          description="Alerts for candidates with rare or specialized healthcare skills"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Experience Level Notifications"
                          description="Updates on senior-level and experienced healthcare professionals"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Certification & Credential Updates"
                          description="Notifications about professionals with new certifications or credentials"
                          defaultChecked={true}
                        />
                        <NotificationSetting
                          title="Geographic Availability Alerts"
                          description="When high-scoring professionals become available in your location"
                          defaultChecked={false}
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
                        description="Important security notifications for your employer account"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Profile Updates"
                        description="Changes to your company profile and employer details"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Privacy Settings Changes"
                        description="Updates to your employer profile privacy settings"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </TabsContent>
                  
                <TabsContent value="push" className="space-y-6">
                  <div className="bg-gradient-to-r from-yellow-50 to-red-50 dark:from-yellow-900/20 dark:to-red-900/20 p-4 rounded-lg mb-6 border border-yellow-200 dark:border-yellow-800">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      Push notifications will appear on your device for urgent recruitment updates. Ensure notifications are enabled in your device settings.
                    </p>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-lg mb-4">Mobile Push Notifications</h3>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Urgent Application Alerts"
                        description="Critical notifications for high-priority candidate applications"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Interview Scheduling Reminders"
                        description="Real-time reminders for upcoming interviews and candidate meetings"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Top Candidate Availability"
                        description="Immediate alerts when high GLOHSEN score professionals are available"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Hiring Deadline Reminders"
                        description="Alerts for recruitment deadlines and position closing dates"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Competitive Intelligence"
                        description="Market updates and competitor hiring activity in your region"
                        defaultChecked={false}
                      />
                      <NotificationSetting
                        title="Platform Updates for Employers"
                        description="Important GLOHSEN platform updates for recruitment features"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-lg mb-4">Desktop Notifications</h3>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Browser Notifications"
                        description="Allow desktop notifications while using the recruitment platform"
                        defaultChecked={false}
                      />
                      <NotificationSetting
                        title="HR System Integration"
                        description="Integrate with your existing HR and recruitment management systems"
                        defaultChecked={false}
                      />
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="sms" className="space-y-6">
                  <div className="bg-gradient-to-r from-red-50 to-yellow-50 dark:from-red-900/20 dark:to-yellow-900/20 p-4 rounded-lg mb-6 border border-red-200 dark:border-red-800">
                    <p className="text-sm text-red-800 dark:text-red-200">
                      SMS notifications will be sent to <strong>+234 800 123 4567</strong> for critical recruitment updates. Standard message rates may apply.
                    </p>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-lg mb-4">SMS Notifications</h3>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Emergency Staffing Alerts"
                        description="Critical alerts for urgent staffing needs and emergency positions"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Interview Confirmations"
                        description="SMS confirmations for scheduled interviews and candidate meetings"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="High-Value Candidate Alerts"
                        description="Immediate SMS when exceptional candidates (GLOHSEN 90+) apply"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Recruitment Deadline Warnings"
                        description="Critical reminders for position closing and hiring deadlines"
                        defaultChecked={false}
                      />
                      <NotificationSetting
                        title="System Maintenance Alerts"
                        description="Important system updates affecting your recruitment activities"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </TabsContent>

                  {/* HIRING ALERTS TAB */}
                  <TabsContent value="custom" className="space-y-6">
                  <div className="bg-gradient-to-r from-red-50 via-amber-50 to-yellow-50 dark:from-red-900/20 dark:via-amber-900/20 dark:to-yellow-900/20 p-4 rounded-lg mb-6 border border-amber-500 dark:border-amber-600">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      <Star className="h-4 w-4 inline mr-2 text-amber-600" />
                      Create personalized hiring alerts tailored to your recruitment needs and organizational goals.
                    </p>
                  </div>

                  {/* Predefined Employer Alerts */}
                  <div className="bg-gradient-to-r from-red-50 to-amber-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <Clock className="h-5 w-5 text-red-600" />
                        <h3 className="font-semibold text-lg text-red-900 dark:text-red-100">Hiring Alert Preferences</h3>
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between py-3 border-b">
                          <div className="space-y-0.5">
                            <p className="font-medium">Wake-up Alert for Urgent Hiring</p>
                            <p className="text-xs text-muted-foreground">Receive alerts for urgent staffing needs and critical positions</p>
                          </div>
                          <Switch 
                            checked={employerAlerts.wakeUpAlert} 
                            onCheckedChange={() => toggleEmployerAlert('wakeUpAlert')} 
                          />
                        </div>
                        
                        {/* Wake-up alert time/date settings */}
                        {employerAlerts.wakeUpAlert && (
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
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:text-white"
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
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:text-white"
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
                                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-amber-500 focus:border-amber-500 dark:bg-gray-700 dark:text-white"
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
                            <p className="font-medium">Candidate Feedback Notifications</p>
                            <p className="text-xs text-muted-foreground">Get notified when candidates provide feedback on your hiring process</p>
                          </div>
                          <Switch 
                            checked={employerAlerts.candidateFeedback} 
                            onCheckedChange={() => toggleEmployerAlert('candidateFeedback')} 
                          />
                        </div>
                        <div className="flex items-center justify-between py-3">
                          <div className="space-y-0.5">
                            <p className="font-medium">Hiring Analytics Notifications</p>
                            <p className="text-xs text-muted-foreground">Receive weekly analytics reports on recruitment performance</p>
                          </div>
                          <Switch 
                            checked={employerAlerts.hiringAnalytics} 
                            onCheckedChange={() => toggleEmployerAlert('hiringAnalytics')} 
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Custom Alert Creation */}
                  <div className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-1 rounded-lg">
                    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg">
                      <div className="flex items-center gap-3 mb-4">
                        <MessageSquare className="h-5 w-5 text-amber-600" />
                        <h3 className="font-semibold text-lg text-amber-900 dark:text-amber-100">Create Custom Hiring Alerts</h3>
                      </div>
                      
                      <div className="flex gap-2 mb-6">
                        <Input
                          placeholder="Enter custom hiring alert name..."
                          value={newAlertName}
                          onChange={(e) => setNewAlertName(e.target.value)}
                          className="flex-1"
                          onKeyPress={(e) => e.key === 'Enter' && addCustomAlert()}
                        />
                        <Button 
                          onClick={addCustomAlert}
                          disabled={!newAlertName.trim()}
                          className="bg-gradient-to-r from-red-600 via-amber-600 to-yellow-600 hover:from-red-700 hover:via-amber-700 hover:to-yellow-700 text-white"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Alert
                        </Button>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300 mb-3">Your Custom Hiring Alerts</h4>
                        {customAlerts.map((alert) => (
                          <div key={alert.id} className="flex items-center justify-between p-3 bg-gradient-to-r from-red-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 rounded-lg border border-amber-200 dark:border-amber-800">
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
                            No custom hiring alerts created yet. Add your first custom alert above.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  </TabsContent>
                </div>
              </Tabs>
              
              <Separator className="my-8" />
              
              {/* Recruitment Schedule Settings */}
              <div className="bg-gradient-to-r from-red-50 via-amber-50 to-yellow-50 dark:from-gray-800 dark:to-gray-700 p-6 rounded-lg mb-6">
                <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                  <Bell className="h-5 w-5 text-red-600" />
                  Recruitment Notification Schedule
                </h3>
                <p className="mb-4 text-sm text-gray-700 dark:text-gray-300">Configure when you want to receive hiring notifications:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Preferred Hours</p>
                    <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                      <option>Business Hours (9am - 6pm)</option>
                      <option>Extended Hours (7am - 8pm)</option>
                      <option>Anytime (for urgent hiring needs)</option>
                      <option>Custom Schedule</option>
                    </select>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Working Days</p>
                    <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                      <option>Weekdays only</option>
                      <option>All days (for urgent staffing)</option>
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
                  className="bg-gradient-to-r from-red-600 via-amber-600 to-yellow-600 hover:from-red-700 hover:via-amber-700 hover:to-yellow-700 text-white px-6"
                  onClick={handleSave}
                  disabled={loading}
                >
                  {loading ? "Saving..." : "Save Recruitment Preferences"}
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default EmployerNotifications;
