import TravelTimeline from '../TravelTimeline';

export default function TravelTimelineExample() {
  const mockSteps = [
    {
      id: "1",
      time: "8:07 AM",
      title: "Leave Home",
      description: "123 Oak Street, Amsterdam",
      type: "departure" as const,
      status: "completed" as const
    },
    {
      id: "2", 
      time: "8:15 AM",
      title: "Walk to Station",
      description: "Amsterdam Central Station",
      type: "walk" as const,
      duration: "8 min",
      status: "current" as const
    },
    {
      id: "3",
      time: "8:15 AM", 
      title: "Board Train",
      description: "Platform 2 - Direction University Quarter",
      type: "travel" as const,
      duration: "32 min",
      status: "upcoming" as const
    },
    {
      id: "4",
      time: "8:47 AM",
      title: "Arrive at University Station", 
      description: "Walk to Mathematics Building",
      type: "arrival" as const,
      duration: "5 min",
      status: "upcoming" as const
    },
    {
      id: "5",
      time: "8:52 AM",
      title: "Arrive at Destination",
      description: "Room 204, Mathematics Building",
      type: "arrival" as const,
      status: "upcoming" as const
    }
  ];

  return (
    <TravelTimeline 
      steps={mockSteps}
      totalDuration="45 min"
    />
  );
}