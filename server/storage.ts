import { 
  type User, 
  type InsertUser, 
  type Appointment, 
  type InsertAppointment,
  type UserLocation,
  type InsertUserLocation,
  type TravelOption,
  type InsertTravelOption
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Appointment methods
  getAppointments(userId: string, limit?: number): Promise<Appointment[]>;
  getAppointmentById(id: string): Promise<Appointment | undefined>;
  getAppointmentByOutlookId(outlookId: string, userId: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  upsertAppointmentFromOutlook(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
  deleteAppointment(id: string): Promise<boolean>;
  getUpcomingAppointments(userId: string): Promise<Appointment[]>;
  
  // User location methods
  getUserLocation(userId: string): Promise<UserLocation | undefined>;
  upsertUserLocation(location: InsertUserLocation): Promise<UserLocation>;
  
  // Travel option methods
  getTravelOptionsForAppointment(appointmentId: string): Promise<TravelOption[]>;
  createTravelOption(travelOption: InsertTravelOption): Promise<TravelOption>;
  deleteTravelOptionsForAppointment(appointmentId: string): Promise<number>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private appointments: Map<string, Appointment>;
  private userLocations: Map<string, UserLocation>;
  private travelOptions: Map<string, TravelOption>;

  constructor() {
    this.users = new Map();
    this.appointments = new Map();
    this.userLocations = new Map();
    this.travelOptions = new Map();
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Appointment methods
  async getAppointments(userId: string, limit?: number): Promise<Appointment[]> {
    const appointments = Array.from(this.appointments.values())
      .filter(apt => apt.userId === userId)
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
    return limit ? appointments.slice(0, limit) : appointments;
  }

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    return this.appointments.get(id);
  }

  async getAppointmentByOutlookId(outlookId: string, userId: string): Promise<Appointment | undefined> {
    return Array.from(this.appointments.values())
      .find(apt => apt.outlookId === outlookId && apt.userId === userId);
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const id = randomUUID();
    const now = new Date();
    const appointment: Appointment = {
      ...insertAppointment,
      id,
      createdAt: now,
      updatedAt: now,
      isAllDay: insertAppointment.isAllDay || 0,
      outlookId: insertAppointment.outlookId || null,
      location: insertAppointment.location || null,
      description: insertAppointment.description || null,
    };
    this.appointments.set(id, appointment);
    return appointment;
  }

  async upsertAppointmentFromOutlook(insertAppointment: InsertAppointment): Promise<Appointment> {
    if (insertAppointment.outlookId && insertAppointment.userId) {
      const existing = await this.getAppointmentByOutlookId(insertAppointment.outlookId, insertAppointment.userId);
      if (existing) {
        const updated = await this.updateAppointment(existing.id, insertAppointment);
        return updated!;
      }
    }
    return this.createAppointment(insertAppointment);
  }

  async updateAppointment(id: string, updates: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const existing = this.appointments.get(id);
    if (!existing) return undefined;
    
    const updated: Appointment = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.appointments.set(id, updated);
    return updated;
  }

  async deleteAppointment(id: string): Promise<boolean> {
    return this.appointments.delete(id);
  }

  async getUpcomingAppointments(userId: string): Promise<Appointment[]> {
    const now = new Date();
    return Array.from(this.appointments.values())
      .filter(apt => apt.userId === userId && apt.startTime > now)
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
      .slice(0, 10);
  }

  // User location methods
  async getUserLocation(userId: string): Promise<UserLocation | undefined> {
    return Array.from(this.userLocations.values()).find(loc => loc.userId === userId);
  }

  async upsertUserLocation(insertLocation: InsertUserLocation): Promise<UserLocation> {
    if (!insertLocation.userId) {
      throw new Error("userId is required for user location");
    }

    const existing = await this.getUserLocation(insertLocation.userId);
    
    if (existing) {
      const updated: UserLocation = {
        ...existing,
        ...insertLocation,
        updatedAt: new Date(),
      };
      this.userLocations.set(existing.id, updated);
      return updated;
    } else {
      const id = randomUUID();
      const location: UserLocation = {
        ...insertLocation,
        id,
        updatedAt: new Date(),
        userId: insertLocation.userId!,
        homeAddress: insertLocation.homeAddress || null,
        schoolAddress: insertLocation.schoolAddress || null,
        homeCoordinates: insertLocation.homeCoordinates || null,
        schoolCoordinates: insertLocation.schoolCoordinates || null,
      };
      this.userLocations.set(id, location);
      return location;
    }
  }

  // Travel option methods
  async getTravelOptionsForAppointment(appointmentId: string): Promise<TravelOption[]> {
    return Array.from(this.travelOptions.values())
      .filter(option => option.appointmentId === appointmentId)
      .sort((a, b) => a.departureTime.getTime() - b.departureTime.getTime());
  }

  async createTravelOption(insertTravelOption: InsertTravelOption): Promise<TravelOption> {
    const id = randomUUID();
    const travelOption: TravelOption = {
      ...insertTravelOption,
      id,
      createdAt: new Date(),
      appointmentId: insertTravelOption.appointmentId || null,
      platform: insertTravelOption.platform || null,
      route: insertTravelOption.route || null,
    };
    this.travelOptions.set(id, travelOption);
    return travelOption;
  }

  async deleteTravelOptionsForAppointment(appointmentId: string): Promise<number> {
    const optionsToDelete = Array.from(this.travelOptions.entries())
      .filter(([_, option]) => option.appointmentId === appointmentId);
    
    optionsToDelete.forEach(([id, _]) => this.travelOptions.delete(id));
    return optionsToDelete.length;
  }
}

export const storage = new MemStorage();
