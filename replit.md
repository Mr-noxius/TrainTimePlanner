# TravelSync - Smart Travel Planning App

## Overview

TravelSync is a smart travel planning application that integrates with Microsoft Outlook calendars to provide optimal departure time recommendations for appointments via public transportation. The app focuses on helping users plan their travel around school, work, and personal appointments by analyzing their calendar events and providing real-time transit options.

The application serves as a productivity tool that combines calendar management with intelligent transportation planning, offering users a unified dashboard to view upcoming appointments, receive travel recommendations, and track their journey in real-time.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Full-Stack Architecture
The application follows a modern full-stack TypeScript architecture with clear separation between client and server responsibilities:

**Frontend**: React-based Single Page Application (SPA) using Vite as the build tool
- Component-based architecture with TypeScript for type safety
- Client-side routing using Wouter for lightweight navigation
- State management through React Query for server state and React hooks for local state

**Backend**: Express.js REST API server
- RESTful API design with clear endpoint structure
- Middleware-based request processing with comprehensive logging
- Error handling middleware for consistent error responses

### Database Design
**PostgreSQL with Drizzle ORM**: Chosen for its robust relational data model and excellent TypeScript integration
- **Users table**: Basic user authentication and profile management
- **Appointments table**: Calendar events with Outlook integration support via `outlookId` field
- **User locations table**: Home and school addresses with geocoded coordinates
- **Travel options table**: Generated travel recommendations linked to specific appointments

The schema supports both manual entry and automated sync from external calendar sources, with proper referential integrity between entities.

### UI Component System
**Radix UI + shadcn/ui**: Material Design 3-inspired component library
- Headless component primitives from Radix UI for accessibility
- Custom-styled components following design system guidelines
- Tailwind CSS for utility-first styling with custom design tokens
- Dark/light mode support with CSS custom properties

### External Service Integration
**Microsoft Graph API Integration**: 
- OAuth-based authentication through Replit's connector system
- Calendar event synchronization with automatic token refresh
- Bi-directional sync support for creating and updating appointments

**Location Services**: 
- Geocoding service integration for address-to-coordinate conversion
- Mock implementation with production-ready interface for real mapping service integration

### State Management Strategy
**React Query for Server State**:
- Automatic caching and synchronization of API data
- Background refetch strategies for real-time data updates
- Optimistic updates for improved user experience

**React Context for Application State**:
- Theme management (dark/light mode) with persistent storage
- User preferences and settings management

### Development Architecture
**Monorepo Structure**: Shared types and utilities between client and server
- `/shared` directory contains database schemas and shared TypeScript types
- Consistent type safety across full stack through Zod schema validation
- Development-optimized with HMR and comprehensive error handling

The architecture prioritizes developer experience with TypeScript throughout, comprehensive error handling, and a component-driven approach that supports rapid feature development while maintaining code quality and type safety.

## External Dependencies

### Core Frameworks & Runtime
- **Node.js**: JavaScript runtime environment
- **Express.js**: Web application framework for the REST API server
- **React**: Frontend UI library with TypeScript support
- **Vite**: Frontend build tool and development server

### Database & ORM
- **PostgreSQL**: Primary database (configured for Neon serverless)
- **Drizzle ORM**: Type-safe database ORM with migration support
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### Microsoft Integration
- **@microsoft/microsoft-graph-client**: Official Microsoft Graph API client
- **Replit Connectors**: OAuth integration system for Outlook authentication

### UI Component Libraries
- **Radix UI**: Comprehensive set of unstyled, accessible UI primitives
- **shadcn/ui**: Pre-styled component library built on Radix UI
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library with React components

### State Management & Data Fetching
- **@tanstack/react-query**: Server state management and caching
- **React Hook Form**: Form state management with validation
- **Zod**: Schema validation and type inference

### Development Tools
- **TypeScript**: Static type checking throughout the stack
- **tsx**: TypeScript execution engine for development
- **esbuild**: Fast JavaScript bundler for production builds

### Date & Time Handling
- **date-fns**: Lightweight date utility library for calendar operations

### Styling & Theming
- **class-variance-authority**: Utility for creating variant-based component APIs
- **clsx**: Utility for constructing className strings conditionally
- **tailwind-merge**: Utility for merging Tailwind CSS classes

The application is designed to be deployment-ready on Replit with built-in support for their connector system for external API authentication, while remaining portable to other deployment platforms.