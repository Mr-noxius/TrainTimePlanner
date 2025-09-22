import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";

interface CalendarConnectionProps {
  isConnected: boolean;
  lastSync: string;
  nextSync: string;
  eventsCount: number;
  onConnect: () => void;
  onSync: () => void;
}

export default function CalendarConnection({
  isConnected,
  lastSync,
  nextSync,
  eventsCount,
  onConnect,
  onSync
}: CalendarConnectionProps) {
  return (
    <Card className="shadow-md" data-testid="card-calendar-connection">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Outlook Calendar
          </CardTitle>
          <Badge 
            className={isConnected 
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" 
              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
            }
            data-testid="badge-connection-status"
          >
            {isConnected ? (
              <>
                <CheckCircle className="w-3 h-3 mr-1" />
                Connected
              </>
            ) : (
              <>
                <AlertCircle className="w-3 h-3 mr-1" />
                Disconnected
              </>
            )}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isConnected ? (
          <>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-muted-foreground">Last sync</div>
                <div className="font-medium" data-testid="text-last-sync">{lastSync}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Next sync</div>
                <div className="font-medium" data-testid="text-next-sync">{nextSync}</div>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div>
                <div className="font-medium" data-testid="text-events-count">{eventsCount} events</div>
                <div className="text-sm text-muted-foreground">in the next 7 days</div>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={onSync}
                data-testid="button-sync-now"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Sync Now
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="text-center py-4">
              <p className="text-muted-foreground mb-4">
                Connect your Outlook calendar to automatically sync your school schedule and get personalized travel recommendations.
              </p>
              <Button 
                onClick={onConnect}
                className="w-full"
                data-testid="button-connect-outlook"
              >
                Connect Outlook Calendar
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}