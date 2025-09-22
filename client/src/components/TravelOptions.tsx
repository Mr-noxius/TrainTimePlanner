import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Train, Bus, Clock, Navigation, ArrowRight } from "lucide-react";

interface TravelOption {
  id: string;
  type: "train" | "bus";
  departureTime: string;
  arrivalTime: string;
  duration: string;
  walkTime: string;
  platform?: string;
  route?: string;
  status: "recommended" | "alternative" | "delayed";
}

interface TravelOptionsProps {
  options: TravelOption[];
  recommendedDepartureTime: string;
}

export default function TravelOptions({ options, recommendedDepartureTime }: TravelOptionsProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "recommended": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "alternative": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "delayed": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  return (
    <Card className="shadow-md" data-testid="card-travel-options">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Navigation className="w-5 h-5 text-primary" />
            Travel Options
          </CardTitle>
          <div className="text-right text-sm">
            <div className="text-muted-foreground">Leave by</div>
            <div className="font-semibold" data-testid="text-departure-time">{recommendedDepartureTime}</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {options.map((option) => (
          <div 
            key={option.id} 
            className="border rounded-lg p-4 hover-elevate cursor-pointer"
            data-testid={`option-${option.type}-${option.id}`}
            onClick={() => console.log(`Selected ${option.type} option ${option.id}`)}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {option.type === "train" ? (
                  <Train className="w-5 h-5 text-primary" />
                ) : (
                  <Bus className="w-5 h-5 text-primary" />
                )}
                <span className="font-medium capitalize">{option.type}</span>
                {option.platform && (
                  <span className="text-sm text-muted-foreground">Platform {option.platform}</span>
                )}
                {option.route && (
                  <span className="text-sm text-muted-foreground">Route {option.route}</span>
                )}
              </div>
              <Badge className={getStatusColor(option.status)}>
                {option.status}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-sm">
                <div>
                  <div className="font-medium">{option.departureTime}</div>
                  <div className="text-muted-foreground">Depart</div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                <div>
                  <div className="font-medium">{option.arrivalTime}</div>
                  <div className="text-muted-foreground">Arrive</div>
                </div>
              </div>
              <div className="text-right text-sm">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{option.duration} + {option.walkTime} walk</span>
                </div>
              </div>
            </div>
          </div>
        ))}
        
        <Button 
          variant="outline" 
          className="w-full"
          data-testid="button-view-more-options"
          onClick={() => console.log('View more options clicked')}
        >
          View More Options
        </Button>
      </CardContent>
    </Card>
  );
}