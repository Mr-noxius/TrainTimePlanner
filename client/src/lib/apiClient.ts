const API_BASE = '/api';

// For demo purposes, we'll use a hardcoded user ID
// In a production app, this would come from authentication
const DEMO_USER_ID = 'demo-user-123';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

class ApiClient {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Calendar and Appointment APIs
  async syncCalendar(): Promise<{ synced: number; errors: string[]; lastSync: Date }> {
    return this.request('/calendar/sync', {
      method: 'POST',
      body: JSON.stringify({ userId: DEMO_USER_ID }),
    });
  }

  async getCalendarStatus(): Promise<{ isConnected: boolean; error?: string }> {
    return this.request('/calendar/status');
  }

  async getUpcomingAppointments(limit?: number): Promise<{
    events: any[];
    nextEvent?: any;
  }> {
    const params = new URLSearchParams({
      userId: DEMO_USER_ID,
      ...(limit && { limit: limit.toString() }),
    });
    return this.request(`/appointments/upcoming?${params}`);
  }

  async getAppointments(limit?: number): Promise<any[]> {
    const params = new URLSearchParams({
      userId: DEMO_USER_ID,
      ...(limit && { limit: limit.toString() }),
    });
    return this.request(`/appointments?${params}`);
  }

  async createAppointment(appointment: any): Promise<any> {
    return this.request('/appointments', {
      method: 'POST',
      body: JSON.stringify({ ...appointment, userId: DEMO_USER_ID }),
    });
  }

  // Location APIs
  async getUserLocation(): Promise<any> {
    try {
      return await this.request(`/locations/${DEMO_USER_ID}`);
    } catch (error) {
      // Return null if location not found (404)
      if (error instanceof Error && error.message.includes('404')) {
        return null;
      }
      throw error;
    }
  }

  async saveUserLocation(location: {
    homeAddress?: string;
    schoolAddress?: string;
  }): Promise<any> {
    return this.request('/locations', {
      method: 'POST',
      body: JSON.stringify({
        userId: DEMO_USER_ID,
        ...location,
      }),
    });
  }

  async geocodeAddress(address: string): Promise<{ coordinates: { lat: number; lng: number } | null }> {
    return this.request('/locations/geocode', {
      method: 'POST',
      body: JSON.stringify({ address }),
    });
  }

  async updateLocationCoordinates(): Promise<{ success: boolean }> {
    return this.request(`/locations/update-coordinates/${DEMO_USER_ID}`, {
      method: 'POST',
    });
  }

  // Travel Options APIs
  async getTravelOptions(appointmentId: string): Promise<any[]> {
    return this.request(`/travel-options/${appointmentId}`);
  }

  async generateTravelOptions(appointmentId: string): Promise<{
    created: number;
    errors: string[];
  }> {
    return this.request(`/travel-options/generate/${appointmentId}`, {
      method: 'POST',
      body: JSON.stringify({ userId: DEMO_USER_ID }),
    });
  }

  // Utility
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request('/health');
  }
}

export const apiClient = new ApiClient();
export { DEMO_USER_ID };