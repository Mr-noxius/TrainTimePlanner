// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  users;
  appointments;
  userLocations;
  travelOptions;
  constructor() {
    this.users = /* @__PURE__ */ new Map();
    this.appointments = /* @__PURE__ */ new Map();
    this.userLocations = /* @__PURE__ */ new Map();
    this.travelOptions = /* @__PURE__ */ new Map();
  }
  // User methods
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  async createUser(insertUser) {
    const id = randomUUID();
    const user = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  // Appointment methods
  async getAppointments(userId, limit) {
    const appointments2 = Array.from(this.appointments.values()).filter((apt) => apt.userId === userId).sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
    return limit ? appointments2.slice(0, limit) : appointments2;
  }
  async getAppointmentById(id) {
    return this.appointments.get(id);
  }
  async getAppointmentByOutlookId(outlookId, userId) {
    return Array.from(this.appointments.values()).find((apt) => apt.outlookId === outlookId && apt.userId === userId);
  }
  async createAppointment(insertAppointment) {
    const id = randomUUID();
    const now = /* @__PURE__ */ new Date();
    const appointment = {
      ...insertAppointment,
      id,
      createdAt: now,
      updatedAt: now,
      isAllDay: insertAppointment.isAllDay || 0,
      outlookId: insertAppointment.outlookId || null,
      location: insertAppointment.location || null,
      description: insertAppointment.description || null
    };
    this.appointments.set(id, appointment);
    return appointment;
  }
  async upsertAppointmentFromOutlook(insertAppointment) {
    if (insertAppointment.outlookId && insertAppointment.userId) {
      const existing = await this.getAppointmentByOutlookId(insertAppointment.outlookId, insertAppointment.userId);
      if (existing) {
        const updated = await this.updateAppointment(existing.id, insertAppointment);
        return updated;
      }
    }
    return this.createAppointment(insertAppointment);
  }
  async updateAppointment(id, updates) {
    const existing = this.appointments.get(id);
    if (!existing) return void 0;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: /* @__PURE__ */ new Date()
    };
    this.appointments.set(id, updated);
    return updated;
  }
  async deleteAppointment(id) {
    return this.appointments.delete(id);
  }
  async getUpcomingAppointments(userId) {
    const now = /* @__PURE__ */ new Date();
    return Array.from(this.appointments.values()).filter((apt) => apt.userId === userId && apt.startTime > now).sort((a, b) => a.startTime.getTime() - b.startTime.getTime()).slice(0, 10);
  }
  // User location methods
  async getUserLocation(userId) {
    return Array.from(this.userLocations.values()).find((loc) => loc.userId === userId);
  }
  async upsertUserLocation(insertLocation) {
    if (!insertLocation.userId) {
      throw new Error("userId is required for user location");
    }
    const existing = await this.getUserLocation(insertLocation.userId);
    if (existing) {
      const updated = {
        ...existing,
        ...insertLocation,
        updatedAt: /* @__PURE__ */ new Date()
      };
      this.userLocations.set(existing.id, updated);
      return updated;
    } else {
      const id = randomUUID();
      const location = {
        ...insertLocation,
        id,
        updatedAt: /* @__PURE__ */ new Date(),
        userId: insertLocation.userId,
        homeAddress: insertLocation.homeAddress || null,
        schoolAddress: insertLocation.schoolAddress || null,
        homeCoordinates: insertLocation.homeCoordinates || null,
        schoolCoordinates: insertLocation.schoolCoordinates || null
      };
      this.userLocations.set(id, location);
      return location;
    }
  }
  // Travel option methods
  async getTravelOptionsForAppointment(appointmentId) {
    return Array.from(this.travelOptions.values()).filter((option) => option.appointmentId === appointmentId).sort((a, b) => a.departureTime.getTime() - b.departureTime.getTime());
  }
  async createTravelOption(insertTravelOption) {
    const id = randomUUID();
    const travelOption = {
      ...insertTravelOption,
      id,
      createdAt: /* @__PURE__ */ new Date(),
      appointmentId: insertTravelOption.appointmentId || null,
      platform: insertTravelOption.platform || null,
      route: insertTravelOption.route || null
    };
    this.travelOptions.set(id, travelOption);
    return travelOption;
  }
  async deleteTravelOptionsForAppointment(appointmentId) {
    const optionsToDelete = Array.from(this.travelOptions.entries()).filter(([_, option]) => option.appointmentId === appointmentId);
    optionsToDelete.forEach(([id, _]) => this.travelOptions.delete(id));
    return optionsToDelete.length;
  }
};
var storage = new MemStorage();

// server/integrations/outlook.ts
import { Client } from "@microsoft/microsoft-graph-client";
var connectionSettings;
async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY ? "repl " + process.env.REPL_IDENTITY : process.env.WEB_REPL_RENEWAL ? "depl " + process.env.WEB_REPL_RENEWAL : null;
  if (!xReplitToken) {
    throw new Error("X_REPLIT_TOKEN not found for repl/depl");
  }
  connectionSettings = await fetch(
    "https://" + hostname + "/api/v2/connection?include_secrets=true&connector_names=outlook",
    {
      headers: {
        "Accept": "application/json",
        "X_REPLIT_TOKEN": xReplitToken
      }
    }
  ).then((res) => res.json()).then((data) => data.items?.[0]);
  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;
  if (!connectionSettings || !accessToken) {
    throw new Error("Outlook not connected");
  }
  return accessToken;
}
async function getUncachableOutlookClient() {
  const accessToken = await getAccessToken();
  return Client.initWithMiddleware({
    authProvider: {
      getAccessToken: async () => accessToken
    }
  });
}

// server/services/outlookService.ts
var OutlookService = class _OutlookService {
  static instance;
  static getInstance() {
    if (!_OutlookService.instance) {
      _OutlookService.instance = new _OutlookService();
    }
    return _OutlookService.instance;
  }
  async syncCalendarEvents(userId) {
    const errors = [];
    let synced = 0;
    try {
      const client = await getUncachableOutlookClient();
      const startTime = (/* @__PURE__ */ new Date()).toISOString();
      const endTime = new Date(Date.now() + 30 * 24 * 60 * 60 * 1e3).toISOString();
      const response = await client.api("/me/events").filter(`start/dateTime ge '${startTime}' and end/dateTime le '${endTime}'`).select("id,subject,location,start,end,bodyPreview,isAllDay").orderby("start/dateTime").get();
      const events = response.value;
      for (const event of events) {
        try {
          const appointment = {
            userId,
            outlookId: event.id,
            title: event.subject || "Untitled Event",
            location: event.location?.displayName || null,
            startTime: new Date(event.start.dateTime),
            endTime: new Date(event.end.dateTime),
            description: event.bodyPreview || null,
            isAllDay: event.isAllDay ? 1 : 0
          };
          await storage.upsertAppointmentFromOutlook(appointment);
          synced++;
        } catch (error) {
          errors.push(`Failed to sync event ${event.subject}: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
      }
      return {
        synced,
        errors,
        lastSync: /* @__PURE__ */ new Date()
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      errors.push(`Failed to fetch calendar events: ${errorMessage}`);
      return {
        synced: 0,
        errors,
        lastSync: /* @__PURE__ */ new Date()
      };
    }
  }
  async getUpcomingEvents(userId, limit = 10) {
    try {
      const appointments2 = await storage.getUpcomingAppointments(userId);
      const limitedAppointments = appointments2.slice(0, limit);
      const events = limitedAppointments.map((apt) => ({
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
        nextEvent: events.length > 0 ? events[0] : void 0
      };
    } catch (error) {
      console.error("Failed to get upcoming events:", error);
      return { events: [] };
    }
  }
  calculateTimeUntil(startTime) {
    const now = /* @__PURE__ */ new Date();
    const diffMs = startTime.getTime() - now.getTime();
    if (diffMs <= 0) return "Now";
    const diffHours = Math.floor(diffMs / (1e3 * 60 * 60));
    const diffMinutes = Math.floor(diffMs % (1e3 * 60 * 60) / (1e3 * 60));
    if (diffHours > 24) {
      const days = Math.floor(diffHours / 24);
      return `${days} day${days > 1 ? "s" : ""}`;
    } else if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    } else {
      return `${diffMinutes} min`;
    }
  }
  async checkConnectionStatus() {
    try {
      const client = await getUncachableOutlookClient();
      await client.api("/me").get();
      return { isConnected: true };
    } catch (error) {
      return {
        isConnected: false,
        error: error instanceof Error ? error.message : "Connection failed"
      };
    }
  }
};
var outlookService = OutlookService.getInstance();

// server/services/locationService.ts
var TRAVEL_MODES = {
  train: { avgSpeed: 60, waitTime: 5, walkToStation: 8 },
  bus: { avgSpeed: 30, waitTime: 3, walkToStation: 5 },
  walk: { avgSpeed: 5, waitTime: 0, walkToStation: 0 }
};
var LocationService = class _LocationService {
  static instance;
  static getInstance() {
    if (!_LocationService.instance) {
      _LocationService.instance = new _LocationService();
    }
    return _LocationService.instance;
  }
  async geocodeAddress(address) {
    const mockCoordinates = {
      "amsterdam": { lat: 52.3676, lng: 4.9041 },
      "central station": { lat: 52.3791, lng: 4.898 },
      "university": { lat: 52.3547, lng: 4.954 },
      "schiphol": { lat: 52.3105, lng: 4.7683 },
      "dam square": { lat: 52.373, lng: 4.8924 }
    };
    const normalizedAddress = address.toLowerCase();
    for (const [key, coords] of Object.entries(mockCoordinates)) {
      if (normalizedAddress.includes(key)) {
        return coords;
      }
    }
    return { lat: 52.3676, lng: 4.9041 };
  }
  calculateDistance(coord1, coord2) {
    const R = 6371;
    const dLat = this.toRadians(coord2.lat - coord1.lat);
    const dLng = this.toRadians(coord2.lng - coord1.lng);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(this.toRadians(coord1.lat)) * Math.cos(this.toRadians(coord2.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }
  async calculateTravelOptions(appointmentId, fromCoords, toCoords, arrivalTime, arrivalBuffer = 10) {
    const distance = this.calculateDistance(fromCoords, toCoords);
    const targetArrival = new Date(arrivalTime.getTime() - arrivalBuffer * 6e4);
    const options = [];
    for (const [mode, config] of Object.entries(TRAVEL_MODES)) {
      const travelTimeMinutes = Math.ceil(distance / config.avgSpeed * 60);
      const totalTimeMinutes = travelTimeMinutes + config.waitTime + config.walkToStation;
      const departureTime = new Date(targetArrival.getTime() - totalTimeMinutes * 6e4);
      const baseOption = {
        appointmentId,
        type: mode,
        arrivalTime: targetArrival,
        duration: travelTimeMinutes,
        walkTime: config.walkToStation,
        platform: mode === "train" ? this.getRandomPlatform() : null,
        route: mode === "bus" ? this.getRandomRoute() : null
      };
      options.push({
        ...baseOption,
        departureTime,
        status: mode === "train" && distance < 20 ? "recommended" : "alternative"
      });
      if (mode !== "walk") {
        const laterDeparture = new Date(departureTime.getTime() + 15 * 6e4);
        options.push({
          ...baseOption,
          departureTime: laterDeparture,
          arrivalTime: new Date(targetArrival.getTime() + 15 * 6e4),
          status: "alternative"
        });
      }
      if (Math.random() > 0.7 && mode !== "walk") {
        const delayedDeparture = new Date(departureTime.getTime() + 10 * 6e4);
        options.push({
          ...baseOption,
          departureTime: delayedDeparture,
          arrivalTime: new Date(targetArrival.getTime() + 10 * 6e4),
          status: "delayed"
        });
      }
    }
    return options.sort((a, b) => a.departureTime.getTime() - b.departureTime.getTime()).slice(0, 5);
  }
  getRandomPlatform() {
    return Math.floor(Math.random() * 8 + 1).toString();
  }
  getRandomRoute() {
    const routes = ["42A", "18", "170", "397", "21", "15"];
    return routes[Math.floor(Math.random() * routes.length)];
  }
  async updateUserLocationCoordinates(userId) {
    const location = await storage.getUserLocation(userId);
    if (!location) return;
    let updated = false;
    const updates = {};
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
  async generateTravelOptionsForAppointment(appointmentId, userId) {
    const errors = [];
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
      let destinationCoords;
      if (appointment.location) {
        destinationCoords = await this.geocodeAddress(appointment.location) || userLocation.schoolCoordinates || { lat: 52.3676, lng: 4.9041 };
      } else {
        destinationCoords = userLocation.schoolCoordinates || { lat: 52.3676, lng: 4.9041 };
      }
      await storage.deleteTravelOptionsForAppointment(appointmentId);
      const options = await this.calculateTravelOptions(
        appointmentId,
        userLocation.homeCoordinates,
        destinationCoords,
        appointment.startTime
      );
      for (const option of options) {
        try {
          await storage.createTravelOption(option);
          created++;
        } catch (error) {
          errors.push(`Failed to save travel option: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
      }
      return { created, errors };
    } catch (error) {
      errors.push(`Failed to generate travel options: ${error instanceof Error ? error.message : "Unknown error"}`);
      return { created, errors };
    }
  }
  formatTimeUntil(date) {
    const now = /* @__PURE__ */ new Date();
    const diffMs = date.getTime() - now.getTime();
    if (diffMs <= 0) return "Now";
    const diffHours = Math.floor(diffMs / (1e3 * 60 * 60));
    const diffMinutes = Math.floor(diffMs % (1e3 * 60 * 60) / (1e3 * 60));
    if (diffHours > 24) {
      const days = Math.floor(diffHours / 24);
      return `${days} day${days > 1 ? "s" : ""}`;
    } else if (diffHours > 0) {
      return `${diffHours}h ${diffMinutes}m`;
    } else {
      return `${diffMinutes} min`;
    }
  }
  determineAppointmentStatus(appointment, travelOptions2) {
    const now = /* @__PURE__ */ new Date();
    const timeUntilAppointment = appointment.startTime.getTime() - now.getTime();
    const hoursUntilAppointment = timeUntilAppointment / (1e3 * 60 * 60);
    if (travelOptions2.length === 0) return "urgent";
    const recommendedOption = travelOptions2.find((opt) => opt.status === "recommended") || travelOptions2[0];
    const timeUntilDeparture = recommendedOption.departureTime.getTime() - now.getTime();
    const minutesUntilDeparture = timeUntilDeparture / (1e3 * 60);
    if (minutesUntilDeparture <= 0) return "urgent";
    if (minutesUntilDeparture <= 15) return "tight";
    if (hoursUntilAppointment <= 2) return "tight";
    return "on-time";
  }
};
var locationService = LocationService.getInstance();

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull()
});
var appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  outlookId: text("outlook_id"),
  title: text("title").notNull(),
  location: text("location"),
  startTime: timestamp("start_time", { withTimezone: true }).notNull(),
  endTime: timestamp("end_time", { withTimezone: true }).notNull(),
  description: text("description"),
  isAllDay: integer("is_all_day").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).default(sql`now()`),
  updatedAt: timestamp("updated_at", { withTimezone: true }).default(sql`now()`)
});
var userLocations = pgTable("user_locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id).unique(),
  homeAddress: text("home_address"),
  schoolAddress: text("school_address"),
  homeCoordinates: json("home_coordinates").$type(),
  schoolCoordinates: json("school_coordinates").$type(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).default(sql`now()`)
});
var travelOptions = pgTable("travel_options", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  appointmentId: varchar("appointment_id").references(() => appointments.id),
  type: text("type").notNull(),
  // 'train' | 'bus' | 'walk'
  departureTime: timestamp("departure_time", { withTimezone: true }).notNull(),
  arrivalTime: timestamp("arrival_time", { withTimezone: true }).notNull(),
  duration: integer("duration").notNull(),
  // in minutes
  walkTime: integer("walk_time").notNull(),
  // in minutes
  platform: text("platform"),
  route: text("route"),
  status: text("status").notNull(),
  // 'recommended' | 'alternative' | 'delayed'
  createdAt: timestamp("created_at", { withTimezone: true }).default(sql`now()`)
});
var insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true
});
var insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertUserLocationSchema = createInsertSchema(userLocations).omit({
  id: true,
  updatedAt: true
});
var insertTravelOptionSchema = createInsertSchema(travelOptions).omit({
  id: true,
  createdAt: true
});

// server/routes.ts
async function registerRoutes(app2) {
  app2.post("/api/calendar/sync", async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }
      const result = await outlookService.syncCalendarEvents(userId);
      res.json(result);
    } catch (error) {
      console.error("Calendar sync error:", error);
      res.status(500).json({
        error: "Failed to sync calendar",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.get("/api/calendar/status", async (req, res) => {
    try {
      const status = await outlookService.checkConnectionStatus();
      res.json(status);
    } catch (error) {
      console.error("Calendar status check error:", error);
      res.status(500).json({
        error: "Failed to check calendar status",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.get("/api/appointments/upcoming", async (req, res) => {
    try {
      const { userId, limit } = req.query;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }
      const result = await outlookService.getUpcomingEvents(
        userId,
        limit ? parseInt(limit) : 10
      );
      res.json(result);
    } catch (error) {
      console.error("Get upcoming appointments error:", error);
      res.status(500).json({
        error: "Failed to get upcoming appointments",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.get("/api/appointments", async (req, res) => {
    try {
      const { userId, limit } = req.query;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }
      const appointments2 = await storage.getAppointments(
        userId,
        limit ? parseInt(limit) : void 0
      );
      res.json(appointments2);
    } catch (error) {
      console.error("Get appointments error:", error);
      res.status(500).json({
        error: "Failed to get appointments",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.post("/api/appointments", async (req, res) => {
    try {
      const data = {
        ...req.body,
        startTime: new Date(req.body.startTime),
        endTime: new Date(req.body.endTime)
      };
      const validatedData = insertAppointmentSchema.parse(data);
      const appointment = await storage.createAppointment(validatedData);
      res.status(201).json(appointment);
    } catch (error) {
      console.error("Create appointment error:", error);
      res.status(400).json({
        error: "Failed to create appointment",
        details: error instanceof Error ? error.message : "Validation failed"
      });
    }
  });
  app2.get("/api/appointments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const appointment = await storage.getAppointmentById(id);
      if (!appointment) {
        return res.status(404).json({ error: "Appointment not found" });
      }
      res.json(appointment);
    } catch (error) {
      console.error("Get appointment error:", error);
      res.status(500).json({
        error: "Failed to get appointment",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.get("/api/locations/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const location = await storage.getUserLocation(userId);
      if (!location) {
        return res.status(404).json({ error: "User location not found" });
      }
      res.json(location);
    } catch (error) {
      console.error("Get location error:", error);
      res.status(500).json({
        error: "Failed to get user location",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.post("/api/locations", async (req, res) => {
    try {
      const validatedData = insertUserLocationSchema.parse(req.body);
      const location = await storage.upsertUserLocation(validatedData);
      res.json(location);
    } catch (error) {
      console.error("Upsert location error:", error);
      res.status(400).json({
        error: "Failed to save user location",
        details: error instanceof Error ? error.message : "Validation failed"
      });
    }
  });
  app2.get("/api/travel-options/:appointmentId", async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const options = await storage.getTravelOptionsForAppointment(appointmentId);
      res.json(options);
    } catch (error) {
      console.error("Get travel options error:", error);
      res.status(500).json({
        error: "Failed to get travel options",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.post("/api/locations/geocode", async (req, res) => {
    try {
      const { address } = req.body;
      if (!address) {
        return res.status(400).json({ error: "address is required" });
      }
      const coordinates = await locationService.geocodeAddress(address);
      res.json({ coordinates });
    } catch (error) {
      console.error("Geocode error:", error);
      res.status(500).json({
        error: "Failed to geocode address",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.post("/api/travel-options/generate/:appointmentId", async (req, res) => {
    try {
      const { appointmentId } = req.params;
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }
      const result = await locationService.generateTravelOptionsForAppointment(appointmentId, userId);
      res.json(result);
    } catch (error) {
      console.error("Generate travel options error:", error);
      res.status(500).json({
        error: "Failed to generate travel options",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.post("/api/locations/update-coordinates/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      await locationService.updateUserLocationCoordinates(userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Update coordinates error:", error);
      res.status(500).json({
        error: "Failed to update location coordinates",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
  app2.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  base: "/TrainTimePlanner/",
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
