import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, MapPin, Calendar, ArrowRight } from "lucide-react";

interface NextAppointmentProps {
  title: string;
  location: string;
  startTime: string;
  endTime: string;
  timeUntil: string;
  status: "on-time" | "tight" | "urgent";
}

export default function NextAppointment({
  title,
  location,
  startTime,
  endTime,
  timeUntil,
  status
}: NextAppointmentProps) {
  const statusColors = {
    "on-time": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    "tight": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    "urgent": "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
  };

  return (
    <Card className="shadow-md" data-testid="card-next-appointment">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Next Appointment
          </CardTitle>
          <Badge className={statusColors[status]} data-testid="badge-status">
            {status === "on-time" && "On Time"}
            {status === "tight" && "Tight Schedule"}
            {status === "urgent" && "Urgent!"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-medium text-lg" data-testid="text-appointment-title">{title}</h3>
          <div className="flex items-center gap-2 text-muted-foreground mt-1">
            <MapPin className="w-4 h-4" />
            <span data-testid="text-location">{location}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-primary" />
            <span data-testid="text-time-range">{startTime} - {endTime}</span>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Starts in</div>
            <div className="font-semibold text-lg" data-testid="text-time-until">{timeUntil}</div>
          </div>
        </div>

        <Button 
          className="w-full" 
          data-testid="button-view-travel-plan"
          onClick={() => console.log('View travel plan clicked')}
        >
          View Travel Plan
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}