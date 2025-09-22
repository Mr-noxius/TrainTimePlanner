import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { outlookService } from "./services/outlookService";
import { locationService } from "./services/locationService";
import { insertAppointmentSchema, insertUserLocationSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Outlook Calendar Routes
  app.post("/api/calendar/sync", async (req, res) => {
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

  app.get("/api/calendar/status", async (req, res) => {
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

  app.get("/api/appointments/upcoming", async (req, res) => {
    try {
      const { userId, limit } = req.query;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      const result = await outlookService.getUpcomingEvents(
        userId as string, 
        limit ? parseInt(limit as string) : 10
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

  // Appointments CRUD Routes
  app.get("/api/appointments", async (req, res) => {
    try {
      const { userId, limit } = req.query;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      const appointments = await storage.getAppointments(
        userId as string, 
        limit ? parseInt(limit as string) : undefined
      );
      res.json(appointments);
    } catch (error) {
      console.error("Get appointments error:", error);
      res.status(500).json({ 
        error: "Failed to get appointments",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/appointments", async (req, res) => {
    try {
      // Parse dates from ISO strings
      const data = {
        ...req.body,
        startTime: new Date(req.body.startTime),
        endTime: new Date(req.body.endTime),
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

  app.get("/api/appointments/:id", async (req, res) => {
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

  // User Location Routes
  app.get("/api/locations/:userId", async (req, res) => {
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

  app.post("/api/locations", async (req, res) => {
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

  // Travel Options Routes
  app.get("/api/travel-options/:appointmentId", async (req, res) => {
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

  // Location Services Routes
  app.post("/api/locations/geocode", async (req, res) => {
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

  app.post("/api/travel-options/generate/:appointmentId", async (req, res) => {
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

  app.post("/api/locations/update-coordinates/:userId", async (req, res) => {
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

  // Test route for development
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
