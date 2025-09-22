import NextAppointment from "./NextAppointment";
import TravelOptions from "./TravelOptions";
import TravelTimeline from "./TravelTimeline";
import CalendarConnection from "./CalendarConnection";
import LocationSettings from "./LocationSettings";
import QuickActions from "./QuickActions";
import ThemeToggle from "./ThemeToggle";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";
import { useState, useEffect } from "react";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);

  // Fetch user location
  const { data: userLocation } = useQuery({
    queryKey: ['userLocation'],
    queryFn: () => apiClient.getUserLocation(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch calendar status
  const { data: calendarStatus } = useQuery({
    queryKey: ['calendarStatus'],
    queryFn: () => apiClient.getCalendarStatus(),
    refetchInterval: 30 * 1000, // Check every 30 seconds
  });

  // Fetch upcoming appointments
  const { data: upcomingData, isLoading: appointmentsLoading } = useQuery({
    queryKey: ['upcomingAppointments'],
    queryFn: () => apiClient.getUpcomingAppointments(10),
    refetchInterval: 30 * 1000, // Refresh every 30 seconds
    enabled: calendarStatus?.isConnected,
  });

  // Fetch travel options for selected appointment
  const { data: travelOptions } = useQuery({
    queryKey: ['travelOptions', selectedAppointmentId],
    queryFn: () => selectedAppointmentId ? apiClient.getTravelOptions(selectedAppointmentId) : Promise.resolve([]),
    enabled: !!selectedAppointmentId,
  });

  // Calendar sync mutation
  const syncCalendarMutation = useMutation({
    mutationFn: () => apiClient.syncCalendar(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['upcomingAppointments'] });
    },
  });

  // Location save mutation
  const saveLocationMutation = useMutation({
    mutationFn: (locations: { homeAddress: string; schoolAddress: string }) => 
      apiClient.saveUserLocation(locations),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userLocation'] });
      // Update coordinates after saving
      apiClient.updateLocationCoordinates();
    },
  });

  // Generate travel options mutation
  const generateTravelMutation = useMutation({
    mutationFn: (appointmentId: string) => apiClient.generateTravelOptions(appointmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['travelOptions'] });
    },
  });

  // Set first appointment as selected when data loads
  useEffect(() => {
    if (upcomingData?.events && upcomingData.events.length > 0 && !selectedAppointmentId) {
      const firstAppointment = upcomingData.events[0];
      setSelectedAppointmentId(firstAppointment.id);
      // Generate travel options for first appointment
      generateTravelMutation.mutate(firstAppointment.id);
    }
  }, [upcomingData, selectedAppointmentId]);

  const nextEvent = upcomingData?.nextEvent;
  const hasUpcomingAppointments = (upcomingData?.events?.length || 0) > 0;

  const handleLocationSave = (homeAddress: string, schoolAddress: string) => {
    saveLocationMutation.mutate({ homeAddress, schoolAddress });
  };

  const handleCalendarSync = () => {
    syncCalendarMutation.mutate();
  };

  const handleConnectCalendar = () => {
    // In a real app, this would trigger OAuth flow
    console.log('Connect calendar clicked - would trigger OAuth flow');
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(date));
  };

  const formatTravelOptions = (options: any[]) => {
    return options.map(option => ({
      id: option.id,
      type: option.type,
      departureTime: formatTime(option.departureTime),
      arrivalTime: formatTime(option.arrivalTime),
      duration: `${option.duration} min`,
      walkTime: `${option.walkTime} min`,
      platform: option.platform,
      route: option.route,
      status: option.status,
    }));
  };

  const generateTimelineSteps = (appointment: any, travelOptions: any[]) => {
    if (!travelOptions.length) return [];

    const recommendedOption = travelOptions.find(opt => opt.status === 'recommended') || travelOptions[0];
    
    return [
      {
        id: "1",
        time: formatTime(recommendedOption.departureTime),
        title: "Leave Home",
        description: userLocation?.homeAddress || "Home",
        type: "departure" as const,
        status: "upcoming" as const
      },
      {
        id: "2",
        time: formatTime(recommendedOption.departureTime),
        title: recommendedOption.type === 'train' ? "Walk to Train Station" : "Walk to Bus Stop",
        description: "To nearest transport station",
        type: "walk" as const,
        duration: `${recommendedOption.walkTime} min`,
        status: "upcoming" as const
      },
      {
        id: "3",
        time: formatTime(recommendedOption.departureTime),
        title: `Board ${recommendedOption.type.charAt(0).toUpperCase() + recommendedOption.type.slice(1)}`,
        description: recommendedOption.platform ? `Platform ${recommendedOption.platform}` : `Route ${recommendedOption.route}`,
        type: "travel" as const,
        duration: `${recommendedOption.duration} min`,
        status: "upcoming" as const
      },
      {
        id: "4",
        time: formatTime(recommendedOption.arrivalTime),
        title: "Arrive at Destination",
        description: appointment.location || "School",
        type: "arrival" as const,
        status: "upcoming" as const
      }
    ];
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50">
        <div className="max-w-md mx-auto flex items-center justify-between p-4">
          <div>
            <h1 className="text-xl font-semibold text-foreground" data-testid="text-app-title">
              TravelSync
            </h1>
            <p className="text-sm text-muted-foreground">Smart travel planning</p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto p-4 space-y-6">
        {/* Next Appointment - Most Important */}
        {appointmentsLoading ? (
          <Card className="shadow-md">
            <CardContent className="pt-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted rounded w-1/3"></div>
                <div className="h-6 bg-muted rounded w-2/3"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </div>
            </CardContent>
          </Card>
        ) : nextEvent ? (
          <NextAppointment
            title={nextEvent.title}
            location={nextEvent.location || "School"}
            startTime={formatTime(nextEvent.startTime)}
            endTime={formatTime(nextEvent.endTime)}
            timeUntil={nextEvent.timeUntil}
            status="tight" // todo: calculate based on travel options
          />
        ) : (
          <Card className="shadow-md">
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground">No upcoming appointments</p>
              {calendarStatus?.isConnected && (
                <p className="text-sm text-muted-foreground mt-2">
                  Your calendar is connected but no events were found in the next 30 days.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Quick Actions for Emergency */}
        {hasUpcomingAppointments && (
          <QuickActions
            onLeaveNow={() => console.log('Leave now clicked')}
            onFindAlternate={() => {
              if (selectedAppointmentId) {
                generateTravelMutation.mutate(selectedAppointmentId);
              }
            }}
            onSetReminder={() => console.log('Set reminder clicked')}
            hasUrgentAppointment={false} // todo: calculate urgency
          />
        )}

        {/* Tabs for Different Views */}
        <Tabs defaultValue="options" className="w-full" data-testid="tabs-main">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="options" data-testid="tab-options">Travel</TabsTrigger>
            <TabsTrigger value="timeline" data-testid="tab-timeline">Timeline</TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="options" className="space-y-4">
            {travelOptions && travelOptions.length > 0 ? (
              <TravelOptions 
                options={formatTravelOptions(travelOptions)}
                recommendedDepartureTime={formatTime(travelOptions[0]?.departureTime)}
              />
            ) : (
              <Card className="shadow-md">
                <CardContent className="pt-6 text-center">
                  <p className="text-muted-foreground">No travel options available</p>
                  {selectedAppointmentId && (
                    <button 
                      onClick={() => generateTravelMutation.mutate(selectedAppointmentId)}
                      className="mt-2 text-primary hover:underline text-sm"
                      disabled={generateTravelMutation.isPending}
                    >
                      {generateTravelMutation.isPending ? 'Generating...' : 'Generate travel options'}
                    </button>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="timeline" className="space-y-4">
            {nextEvent && travelOptions && travelOptions.length > 0 ? (
              <TravelTimeline 
                steps={generateTimelineSteps(nextEvent, travelOptions)}
                totalDuration={`${travelOptions[0]?.duration + travelOptions[0]?.walkTime} min`}
              />
            ) : (
              <Card className="shadow-md">
                <CardContent className="pt-6 text-center">
                  <p className="text-muted-foreground">Timeline will appear once travel options are generated</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <CalendarConnection
              isConnected={calendarStatus?.isConnected || false}
              lastSync={syncCalendarMutation.data?.lastSync ? new Date(syncCalendarMutation.data.lastSync).toLocaleString() : "Never"}
              nextSync="in 30 seconds"
              eventsCount={upcomingData?.events?.length || 0}
              onConnect={handleConnectCalendar}
              onSync={handleCalendarSync}
            />
            
            <LocationSettings
              homeAddress={userLocation?.homeAddress || ""}
              schoolAddress={userLocation?.schoolAddress || ""}
              onSave={handleLocationSave}
            />
          </TabsContent>
        </Tabs>

        {/* Footer Info */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="text-center text-sm text-muted-foreground">
              <p>Live transit data updates every 30 seconds</p>
              <p className="mt-1">Based on real-time schedules and traffic</p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}