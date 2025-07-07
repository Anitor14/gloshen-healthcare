
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Bell, BellOff, Stethoscope, GraduationCap, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const NotificationSetting = ({ title, description, defaultChecked = true }) => {
  const [enabled, setEnabled] = useState(defaultChecked);
  
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-none">
      <div className="space-y-0.5">
        <p className="font-medium">{title}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <Switch checked={enabled} onCheckedChange={setEnabled} />
    </div>
  );
};

const ProfessionalNotifications = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  const handleSave = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      toast({
        title: "Professional notification settings saved",
        description: "Your professional notification preferences have been updated successfully.",
      });
    }, 1000);
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <Card className="p-8 shadow-xl border-0 bg-white/90 backdrop-blur-sm">
            {/* Professional Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Stethoscope className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Professional Notifications</h1>
                  <p className="text-gray-600 mt-1">Manage your healthcare professional communication preferences</p>
                </div>
              </div>
              <Button 
                variant="outline" 
                className="flex items-center gap-2 border-blue-200 text-blue-700 hover:bg-blue-50" 
                onClick={() => {
                  toast({
                    title: "All professional notifications cleared",
                    description: "Your notification queue has been cleared.",
                  });
                }}
              >
                <BellOff size={16} /> 
                Clear All
              </Button>
            </div>
            
            <Tabs defaultValue="email" className="w-full">
              <TabsList className="grid grid-cols-3 mb-8 bg-blue-50">
                <TabsTrigger value="email" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Email</TabsTrigger>
                <TabsTrigger value="push" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">Push Notifications</TabsTrigger>
                <TabsTrigger value="sms" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white">SMS</TabsTrigger>
              </TabsList>
              
              <TabsContent value="email" className="space-y-6">
                <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
                  <p className="text-sm text-blue-800">
                    Professional email notifications will be sent to <strong>professional@example.com</strong>
                  </p>
                </div>
                
                {/* Professional Development Section */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-1 rounded-lg">
                  <div className="bg-white p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <GraduationCap className="h-5 w-5 text-blue-600" />
                      <h3 className="font-semibold text-lg text-blue-900">Professional Development</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="CME Course Updates"
                        description="Notifications about relevant continuing medical education courses"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="GLOHSEN Score Changes"
                        description="Updates when your professional competency score changes"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Certification Reminders"
                        description="Reminders about upcoming certification renewals and deadlines"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Medical Journal Updates"
                        description="New publications and research in your specialty areas"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Conference & Webinar Invitations"
                        description="Professional conferences, workshops, and training opportunities"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Career Opportunities */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-1 rounded-lg">
                  <div className="bg-white p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <Stethoscope className="h-5 w-5 text-green-600" />
                      <h3 className="font-semibold text-lg text-green-900">Career Opportunities</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Healthcare Job Matches"
                        description="New positions matching your medical specialty and experience"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Application Status Updates"
                        description="Updates on your healthcare job applications and interview requests"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Employer Interest"
                        description="When healthcare employers view or express interest in your profile"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Locum & Contract Opportunities"
                        description="Short-term and contract positions in your area"
                        defaultChecked={false}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Professional Network */}
                <div className="bg-gradient-to-r from-purple-50 to-violet-50 p-1 rounded-lg">
                  <div className="bg-white p-6 rounded-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <Users className="h-5 w-5 text-purple-600" />
                      <h3 className="font-semibold text-lg text-purple-900">Professional Network</h3>
                    </div>
                    <div className="space-y-1">
                      <NotificationSetting
                        title="Colleague Messages"
                        description="Direct messages from other healthcare professionals"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Professional Forum Activity"
                        description="Updates from medical discussions and case studies you follow"
                        defaultChecked={false}
                      />
                      <NotificationSetting
                        title="Mentorship Opportunities"
                        description="Invitations to mentor students or participate in mentorship programs"
                        defaultChecked={true}
                      />
                      <NotificationSetting
                        title="Peer Collaboration Requests"
                        description="Research collaboration and professional project invitations"
                        defaultChecked={true}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Account & Security */}
                <div className="bg-white p-6 rounded-lg shadow-sm border">
                  <h3 className="font-semibold text-lg mb-4">Account & Security</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Security Alerts"
                      description="Important security notifications for your professional account"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Profile Updates"
                      description="Changes to your professional credentials and account details"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Privacy Settings Changes"
                      description="Updates to your professional profile privacy settings"
                      defaultChecked={true}
                    />
                  </div>
                </div>
              </TabsContent>
                
              <TabsContent value="push" className="space-y-6">
                <div className="bg-green-50 p-4 rounded-lg mb-6 border border-green-200">
                  <p className="text-sm text-green-800">
                    Push notifications will appear on your device for urgent professional updates. Ensure notifications are enabled in your device settings.
                  </p>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow-sm border">
                  <h3 className="font-semibold text-lg mb-4">Mobile Push Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Urgent Healthcare Alerts"
                      description="Critical updates requiring immediate attention"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Patient Messages"
                      description="Real-time notifications for patient communications"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Shift & Schedule Updates"
                      description="Changes to your work schedule or shifts"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="CME Deadlines"
                      description="Approaching continuing education deadlines"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Peer Consultations"
                      description="Consultation requests from colleagues"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Professional Updates"
                      description="Important GLOHSEN platform updates for professionals"
                      defaultChecked={true}
                    />
                  </div>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow-sm border">
                  <h3 className="font-semibold text-lg mb-4">Desktop Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Browser Notifications"
                      description="Allow desktop notifications while using the platform"
                      defaultChecked={false}
                    />
                    <NotificationSetting
                      title="System Integration"
                      description="Integrate with your healthcare management systems"
                      defaultChecked={false}
                    />
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="sms" className="space-y-6">
                <div className="bg-yellow-50 p-4 rounded-lg mb-6 border border-yellow-200">
                  <p className="text-sm text-yellow-800">
                    SMS notifications will be sent to <strong>+234 800 123 4567</strong> for critical professional updates. Standard message rates may apply.
                  </p>
                </div>
                
                <div className="bg-white p-6 rounded-lg shadow-sm border">
                  <h3 className="font-semibold text-lg mb-4">SMS Notifications</h3>
                  <div className="space-y-1">
                    <NotificationSetting
                      title="Emergency Alerts"
                      description="Critical security and emergency notifications"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Interview Confirmations"
                      description="Healthcare job interview reminders and confirmations"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Certification Expiry"
                      description="Critical reminders for expiring medical certifications"
                      defaultChecked={true}
                    />
                    <NotificationSetting
                      title="Urgent Professional Messages"
                      description="High-priority messages from healthcare institutions"
                      defaultChecked={false}
                    />
                    <NotificationSetting
                      title="Schedule Changes"
                      description="Last-minute changes to work schedules or assignments"
                      defaultChecked={true}
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            
            <Separator className="my-8" />
            
            {/* Professional Schedule Settings */}
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-6 rounded-lg mb-6">
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Bell className="h-5 w-5 text-blue-600" />
                Professional Notification Schedule
              </h3>
              <p className="mb-4 text-sm text-gray-700">Configure when you want to receive professional notifications:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm font-medium mb-2 text-gray-700">Preferred Hours</p>
                  <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    <option>Anytime (24/7 for emergencies)</option>
                    <option>Business Hours (8am - 6pm)</option>
                    <option>Extended Hours (6am - 10pm)</option>
                    <option>On-Call Hours Only</option>
                    <option>Custom Schedule</option>
                  </select>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2 text-gray-700">Work Days</p>
                  <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    <option>All days (Emergency availability)</option>
                    <option>Weekdays only</option>
                    <option>Shift schedule</option>
                    <option>Custom schedule</option>
                  </select>
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-4">
              <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50">
                Cancel
              </Button>
              <Button 
                className="bg-blue-600 hover:bg-blue-700 text-white px-6"
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? "Saving..." : "Save Professional Preferences"}
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default ProfessionalNotifications;
