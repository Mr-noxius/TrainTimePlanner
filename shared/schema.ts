import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const appointments = pgTable("appointments", {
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
  updatedAt: timestamp("updated_at", { withTimezone: true }).default(sql`now()`),
});

export const userLocations = pgTable("user_locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id).unique(),
  homeAddress: text("home_address"),
  schoolAddress: text("school_address"),
  homeCoordinates: json("home_coordinates").$type<{lat: number, lng: number}>(),
  schoolCoordinates: json("school_coordinates").$type<{lat: number, lng: number}>(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).default(sql`now()`),
});

export const travelOptions = pgTable("travel_options", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  appointmentId: varchar("appointment_id").references(() => appointments.id),
  type: text("type").notNull(), // 'train' | 'bus' | 'walk'
  departureTime: timestamp("departure_time", { withTimezone: true }).notNull(),
  arrivalTime: timestamp("arrival_time", { withTimezone: true }).notNull(),
  duration: integer("duration").notNull(), // in minutes
  walkTime: integer("walk_time").notNull(), // in minutes
  platform: text("platform"),
  route: text("route"),
  status: text("status").notNull(), // 'recommended' | 'alternative' | 'delayed'
  createdAt: timestamp("created_at", { withTimezone: true }).default(sql`now()`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserLocationSchema = createInsertSchema(userLocations).omit({
  id: true,
  updatedAt: true,
});

export const insertTravelOptionSchema = createInsertSchema(travelOptions).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type UserLocation = typeof userLocations.$inferSelect;
export type InsertUserLocation = z.infer<typeof insertUserLocationSchema>;
export type TravelOption = typeof travelOptions.$inferSelect;
export type InsertTravelOption = z.infer<typeof insertTravelOptionSchema>;
