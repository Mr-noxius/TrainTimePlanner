import { storage } from "../storage";
import { type InsertTravelOption } from "@shared/schema";

interface Coordinates {
  lat: number;
  lng: number;
}

interface TravelModeConfig {
  avgSpeed: number; // km/h
  waitTime: number; // minutes
  walkToStation: number; // minutes
}

const TRAVEL_MODES: Record<string, TravelModeConfig> = {
  train: { avgSpeed: 60, waitTime: 5, walkToStation: 8 },
  bus: { avgSpeed: 30, waitTime: 3, walkToStation: 5 },
  walk: { avgSpeed: 5, waitTime: 0, walkToStation: 0 }
};

export class LocationService {
  private static instance: LocationService;

  static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  async geocodeAddress(address: string): Promise<Coordinates | null> {
    // Simplified geocoding - in production, use Google Maps API or similar
    // For now, return mock coordinates for common Amsterdam locations
    const mockCoordinates: Record<string, Coordinates> = {
      "amsterdam": { lat: 52.3676, lng: 4.9041 },
      "central station": { lat: 52.3791, lng: 4.8980 },
      "university": { lat: 52.3547, lng: 4.9540 },
      "schiphol": { lat: 52.3105, lng: 4.7683 },
      "dam square": { lat: 52.3730, lng: 4.8924 }
    };

    const normalizedAddress = address.toLowerCase();
    
    for (const [key, coords] of Object.entries(mockCoordinates)) {
      if (normalizedAddress.includes(key)) {
        return coords;
      }
    }

    // Default to Amsterdam center if no match
    return { lat: 52.3676, lng: 4.9041 };
  }

  private calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
    // Haversine formula to calculate distance between two points
    const R = 6371; // Earth's radius in km
    const dLat = this.toRadians(coord2.lat - coord1.lat);
    const dLng = this.toRadians(coord2.lng - coord1.lng);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(coord1.lat)) * Math.cos(this.toRadians(coord2.lat)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  async calculateTravelOptions(
    appointmentId: string,
    fromCoords: Coordinates,
    toCoords: Coordinates,
    arrivalTime: Date,
    arrivalBuffer: number = 10 // minutes before appointment
  ): Promise<any[]> {
    const distance = this.calculateDistance(fromCoords, toCoords);
    const targetArrival = new Date(arrivalTime.getTime() - arrivalBuffer * 60000);
    
    const options: any[] = [];

    // Calculate for each travel mode
    for (const [mode, config] of Object.entries(TRAVEL_MODES)) {
      const travelTimeMinutes = Math.ceil((distance / config.avgSpeed) * 60);
      const totalTimeMinutes = travelTimeMinutes + config.waitTime + config.walkToStation;
      
      const departureTime = new Date(targetArrival.getTime() - totalTimeMinutes * 60000);
      
      // Create multiple options with different departure times
      const baseOption = {
        appointmentId,
        type: mode,
        arrivalTime: targetArrival,
        duration: travelTimeMinutes,
        walkTime: config.walkToStation,
        platform: mode === 'train' ? this.getRandomPlatform() : null,
        route: mode === 'bus' ? this.getRandomRoute() : null,
      };

      // Recommended option (earliest reasonable departure)
      options.push({
        ...baseOption,
        departureTime,
        status: mode === 'train' && distance < 20 ? 'recommended' : 'alternative'
      });

      // Alternative option (15 minutes later)
      if (mode !== 'walk') {
        const laterDeparture = new Date(departureTime.getTime() + 15 * 60000);
        options.push({
          ...baseOption,
          departureTime: laterDeparture,
          arrivalTime: new Date(targetArrival.getTime() + 15 * 60000),
          status: 'alternative'
        });
      }

      // Delayed option (simulate real-world delays)
      if (Math.random() > 0.7 && mode !== 'walk') {
        const delayedDeparture = new Date(departureTime.getTime() + 10 * 60000);
        options.push({
          ...baseOption,
          departureTime: delayedDeparture,
          arrivalTime: new Date(targetArrival.getTime() + 10 * 60000),
          status: 'delayed'
        });
      }
    }

    // Sort by departure time and return best options
    return options
      .sort((a, b) => a.departureTime.getTime() - b.departureTime.getTime())
      .slice(0, 5); // Return top 5 options
  }

  private getRandomPlatform(): string {
    return Math.floor(Math.random() * 8 + 1).toString();
  }

  private getRandomRoute(): string {
    const routes = ['42A', '18', '170', '397', '21', '15'];
    return routes[Math.floor(Math.random() * routes.length)];
  }

  async updateUserLocationCoordinates(userId: string): Promise<void> {
    const location = await storage.getUserLocation(userId);
    if (!location) return;

    let updated = false;
    const updates: any = {};

    if (location.homeAddress && !location.homeCoordinates) {
      const coords = await this.geocodeAddress(location.homeAddress);
      if (coords) {
        updates.homeCoordinates = coords;
        updated = true;
      }
    }

    if (location.schoolAddress && !location.schoolCoordinates) {
      const coords = await this.geocodeAddress(location.schoolAddress);
      if (coords) {
        updates.schoolCoordinates = coords;
        updated = true;
      }
    }

    if (updated) {
      await storage.upsertUserLocation({
        userId,
        ...updates
      });
    }
  }

  async generateTravelOptionsForAppointment(
    appointmentId: string,
    userId: string
  ): Promise<{ created: number; errors: string[] }> {
    const errors: string[] = [];
    let created = 0;

    try {
      const appointment = await storage.getAppointmentById(appointmentId);
      if (!appointment) {
        errors.push("Appointment not found");
        return { created, errors };
      }

      const userLocation = await storage.getUserLocation(userId);
      if (!userLocation || !userLocation.homeCoordinates) {
        errors.push("User home location not set or geocoded");
        return { created, errors };
      }

      let destinationCoords: Coordinates;

      if (appointment.location) {
        destinationCoords = await this.geocodeAddress(appointment.location) || 
                           userLocation.schoolCoordinates || 
                           { lat: 52.3676, lng: 4.9041 };
      } else {
        destinationCoords = userLocation.schoolCoordinates || 
                           { lat: 52.3676, lng: 4.9041 };
      }

      // Clear existing travel options for this appointment
      await storage.deleteTravelOptionsForAppointment(appointmentId);

      // Generate new travel options
      const options = await this.calculateTravelOptions(
        appointmentId,
        userLocation.homeCoordinates,
        destinationCoords,
        appointment.startTime
      );

      // Save travel options to storage
      for (const option of options) {
        try {
          await storage.createTravelOption(option);
          created++;
        } catch (error) {
          errors.push(`Failed to save travel option: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      return { created, errors };

    } catch (error) {
      errors.push(`Failed to generate travel options: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { created, errors };
    }
  }

  formatTimeUntil(date: Date): string {
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    
    if (diffMs <= 0) return 'Now';
    
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffHours > 24) {
      const days = Math.floor(diffHours / 24);
      return `${days} day${days > 1 ? 's' : ''}`;
    } else if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    } else {
      return `${diffMinutes} min`;
    }
  }

  determineAppointmentStatus(appointment: any, travelOptions: any[]): "on-time" | "tight" | "urgent" {
    const now = new Date();
    const timeUntilAppointment = appointment.startTime.getTime() - now.getTime();
    const hoursUntilAppointment = timeUntilAppointment / (1000 * 60 * 60);

    if (travelOptions.length === 0) return "urgent";

    const recommendedOption = travelOptions.find(opt => opt.status === 'recommended') || travelOptions[0];
    const timeUntilDeparture = recommendedOption.departureTime.getTime() - now.getTime();
    const minutesUntilDeparture = timeUntilDeparture / (1000 * 60);

    if (minutesUntilDeparture <= 0) return "urgent";
    if (minutesUntilDeparture <= 15) return "tight";
    if (hoursUntilAppointment <= 2) return "tight";
    
    return "on-time";
  }
}

export const locationService = LocationService.getInstance();