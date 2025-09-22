import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, ArrowDown } from "lucide-react";

interface TimelineStep {
  id: string;
  time: string;
  title: string;
  description: string;
  type: "departure" | "travel" | "arrival" | "walk";
  duration?: string;
  status: "upcoming" | "current" | "completed";
}

interface TravelTimelineProps {
  steps: TimelineStep[];
  totalDuration: string;
}

export default function TravelTimeline({ steps, totalDuration }: TravelTimelineProps) {
  const getStepColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500";
      case "current": return "bg-primary";
      case "upcoming": return "bg-muted";
      default: return "bg-muted";
    }
  };

  const getTextColor = (status: string) => {
    switch (status) {
      case "completed": return "text-green-700 dark:text-green-300";
      case "current": return "text-primary";
      case "upcoming": return "text-muted-foreground";
      default: return "text-muted-foreground";
    }
  };

  return (
    <Card className="shadow-md" data-testid="card-travel-timeline">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Travel Timeline
          </CardTitle>
          <Badge variant="outline" data-testid="badge-total-duration">
            Total: {totalDuration}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-start gap-4 pb-6 last:pb-0">
              {/* Timeline dot and line */}
              <div className="flex flex-col items-center">
                <div 
                  className={`w-3 h-3 rounded-full ${getStepColor(step.status)}`}
                  data-testid={`timeline-dot-${step.id}`}
                />
                {index < steps.length - 1 && (
                  <div className="w-px h-12 bg-border mt-2" />
                )}
              </div>

              {/* Step content */}
              <div className="flex-1 pt-0">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`font-medium ${getTextColor(step.status)}`} data-testid={`step-time-${step.id}`}>
                      {step.time}
                    </span>
                    {step.duration && (
                      <Badge variant="secondary" className="text-xs">
                        {step.duration}
                      </Badge>
                    )}
                  </div>
                  {step.status === "current" && (
                    <Badge className="bg-primary text-primary-foreground">
                      Current
                    </Badge>
                  )}
                </div>
                <h4 className={`font-medium mb-1 ${getTextColor(step.status)}`} data-testid={`step-title-${step.id}`}>
                  {step.title}
                </h4>
                <p className="text-sm text-muted-foreground" data-testid={`step-description-${step.id}`}>
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}