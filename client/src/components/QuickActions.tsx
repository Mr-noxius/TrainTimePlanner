import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Navigation, Clock, AlertTriangle } from "lucide-react";

interface QuickActionsProps {
  onLeaveNow: () => void;
  onFindAlternate: () => void;
  onSetReminder: () => void;
  hasUrgentAppointment: boolean;
}

export default function QuickActions({
  onLeaveNow,
  onFindAlternate,
  onSetReminder,
  hasUrgentAppointment
}: QuickActionsProps) {
  return (
    <Card className="shadow-md" data-testid="card-quick-actions">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button 
          variant={hasUrgentAppointment ? "destructive" : "default"}
          className="w-full"
          onClick={onLeaveNow}
          data-testid="button-leave-now"
        >
          {hasUrgentAppointment && <AlertTriangle className="w-4 h-4 mr-2" />}
          <Navigation className="w-4 h-4 mr-2" />
          Leave Now
        </Button>

        <div className="grid grid-cols-2 gap-3">
          <Button 
            variant="outline"
            onClick={onFindAlternate}
            data-testid="button-find-alternate"
            className="flex flex-col items-center gap-1 h-auto py-3"
          >
            <Navigation className="w-4 h-4" />
            <span className="text-sm">Find Alternate Route</span>
          </Button>

          <Button 
            variant="outline"
            onClick={onSetReminder}
            data-testid="button-set-reminder"
            className="flex flex-col items-center gap-1 h-auto py-3"
          >
            <Clock className="w-4 h-4" />
            <span className="text-sm">Set Reminder</span>
          </Button>
        </div>

        <div className="text-xs text-muted-foreground text-center">
          Emergency actions for when you need to leave immediately or find backup options
        </div>
      </CardContent>
    </Card>
  );
}