import TravelOptions from '../TravelOptions';

export default function TravelOptionsExample() {
  const mockOptions = [
    {
      id: "1",
      type: "train" as const,
      departureTime: "8:15 AM",
      arrivalTime: "8:47 AM",
      duration: "32 min",
      walkTime: "8 min",
      platform: "2",
      status: "recommended" as const
    },
    {
      id: "2",
      type: "bus" as const,
      departureTime: "8:05 AM",
      arrivalTime: "8:52 AM",
      duration: "47 min",
      walkTime: "5 min",
      route: "42A",
      status: "alternative" as const
    },
    {
      id: "3",
      type: "train" as const,
      departureTime: "8:45 AM",
      arrivalTime: "9:17 AM",
      duration: "32 min",
      walkTime: "8 min",
      platform: "1",
      status: "delayed" as const
    }
  ];

  return (
    <TravelOptions 
      options={mockOptions}
      recommendedDepartureTime="8:07 AM"
    />
  );
}