import { getUncachableOutlookClient } from "../integrations/outlook";
import { storage } from "../storage";
import { type InsertAppointment } from "@shared/schema";

interface OutlookEvent {
  id: string;
  subject: string;
  location?: {
    displayName?: string;
  };
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  bodyPreview?: string;
  isAllDay: boolean;
}

export class OutlookService {
  private static instance: OutlookService;

  static getInstance(): OutlookService {
    if (!OutlookService.instance) {
      OutlookService.instance = new OutlookService();
    }
    return OutlookService.instance;
  }

  async syncCalendarEvents(userId: string): Promise<{ 
    synced: number; 
    errors: string[]; 
    lastSync: Date 
  }> {
    const errors: string[] = [];
    let synced = 0;

    try {
      const client = await getUncachableOutlookClient();
      
      // Get events for the next 30 days
      const startTime = new Date().toISOString();
      const endTime = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      
      const response = await client
        .api('/me/events')
        .filter(`start/dateTime ge '${startTime}' and end/dateTime le '${endTime}'`)
        .select('id,subject,location,start,end,bodyPreview,isAllDay')
        .orderby('start/dateTime')
        .get();

      const events = response.value as OutlookEvent[];

      for (const event of events) {
        try {
          const appointment: InsertAppointment = {
            userId,
            outlookId: event.id,
            title: event.subject || 'Untitled Event',
            location: event.location?.displayName || null,
            startTime: new Date(event.start.dateTime),
            endTime: new Date(event.end.dateTime),
            description: event.bodyPreview || null,
            isAllDay: event.isAllDay ? 1 : 0,
          };

          await storage.upsertAppointmentFromOutlook(appointment);
          synced++;
        } catch (error) {
          errors.push(`Failed to sync event ${event.subject}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      return {
        synced,
        errors,
        lastSync: new Date()
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      errors.push(`Failed to fetch calendar events: ${errorMessage}`);
      
      return {
        synced: 0,
        errors,
        lastSync: new Date()
      };
    }
  }

  async getUpcomingEvents(userId: string, limit: number = 10): Promise<{
    events: any[];
    nextEvent?: any;
  }> {
    try {
      const appointments = await storage.getUpcomingAppointments(userId);
      const limitedAppointments = appointments.slice(0, limit);

      const events = limitedAppointments.map(apt => ({
        id: apt.id,
        title: apt.title,
        location: apt.location,
        startTime: apt.startTime,
        endTime: apt.endTime,
        description: apt.description,
        isAllDay: apt.isAllDay,
        timeUntil: this.calculateTimeUntil(apt.startTime)
      }));

      return {
        events,
        nextEvent: events.length > 0 ? events[0] : undefined
      };
    } catch (error) {
      console.error('Failed to get upcoming events:', error);
      return { events: [] };
    }
  }

  private calculateTimeUntil(startTime: Date): string {
    const now = new Date();
    const diffMs = startTime.getTime() - now.getTime();
    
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

  async checkConnectionStatus(): Promise<{
    isConnected: boolean;
    error?: string;
  }> {
    try {
      const client = await getUncachableOutlookClient();
      await client.api('/me').get();
      return { isConnected: true };
    } catch (error) {
      return {
        isConnected: false,
        error: error instanceof Error ? error.message : 'Connection failed'
      };
    }
  }
}

export const outlookService = OutlookService.getInstance();