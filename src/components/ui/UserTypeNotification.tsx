import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, XCircle, Info } from 'lucide-react';
import type { UserRole } from '@/lib/unis';
import type { UserTypeValidationResult } from '@/services/userTypeValidationService';

interface UserTypeNotificationProps {
  validationResult: UserTypeValidationResult;
  selectedUserType: UserRole;
  onClose: () => void;
  onRegisterNewType?: () => void;
  onSwitchUserType?: (userType: UserRole) => void;
}

const UserTypeNotification: React.FC<UserTypeNotificationProps> = ({
  validationResult,
  selectedUserType,
  onClose,
  onRegisterNewType,
  onSwitchUserType
}) => {
  const { isValid, registeredUserTypes, canRegisterAs, message } = validationResult;

  const getIcon = () => {
    if (isValid) return <CheckCircle className="h-5 w-5 text-green-500" />;
    return <XCircle className="h-5 w-5 text-red-500" />;
  };

  const getAlertVariant = () => {
    return isValid ? 'default' : 'destructive';
  };

  const formatUserType = (userType: UserRole): string => {
    return userType.charAt(0).toUpperCase() + userType.slice(1);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md mx-auto shadow-2xl">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-2">
            {getIcon()}
          </div>
          <CardTitle className="text-xl font-bold">
            {isValid ? 'Login Successful' : 'Login Not Allowed'}
          </CardTitle>
          <CardDescription>
            User Type: {formatUserType(selectedUserType)}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <Alert variant={getAlertVariant()}>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {isValid ? 'Access Granted' : 'Access Denied'}
            </AlertTitle>
            <AlertDescription className="mt-2">
              {message}
            </AlertDescription>
          </Alert>

          {!isValid && registeredUserTypes.length > 0 && (
            <div className="space-y-3">
              <div>
                <h4 className="font-semibold text-sm mb-2">Your Registered User Types:</h4>
                <div className="flex flex-wrap gap-2">
                  {registeredUserTypes.map((userType) => (
                    <Badge 
                      key={userType} 
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                      onClick={() => onSwitchUserType?.(userType)}
                    >
                      {formatUserType(userType)}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Click on a badge to switch to that user type
                </p>
              </div>

              {canRegisterAs && canRegisterAs.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">Available Registration Options:</h4>
                  <div className="flex flex-wrap gap-2">
                    {canRegisterAs.map((userType) => (
                      <Badge 
                        key={userType} 
                        variant="outline"
                        className="cursor-pointer hover:bg-green-100 hover:border-green-500"
                      >
                        {formatUserType(userType)}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    You can register for these additional user types
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button 
              variant="outline" 
              onClick={onClose}
              className="flex-1"
            >
              {isValid ? 'Continue' : 'Close'}
            </Button>
            
            {!isValid && canRegisterAs && canRegisterAs.length > 0 && (
              <Button 
                onClick={onRegisterNewType}
                className="flex-1 bg-gradient-to-r from-[#ea384c] to-[#D4AF37] hover:from-[#d12e42] hover:to-[#B8941F]"
              >
                Register New Type
              </Button>
            )}
          </div>

          {!isValid && registeredUserTypes.length === 0 && (
            <div className="text-center pt-2">
              <p className="text-sm text-muted-foreground mb-3">
                Don't have an account yet?
              </p>
              <Button 
                onClick={onRegisterNewType}
                className="w-full bg-gradient-to-r from-[#ea384c] to-[#D4AF37] hover:from-[#d12e42] hover:to-[#B8941F]"
              >
                Sign Up Now
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserTypeNotification;