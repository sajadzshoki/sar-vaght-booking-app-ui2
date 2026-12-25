/**
 * Seed data & legacy-compatible exports. Live runtime state comes from src/services/store.ts.
 */
import { workspace } from "./workspace";

export type {
  AmenityKey,
  Appointment,
  AppointmentStatus,
  Business,
  BusinessStatus,
  Category,
  CategoryIcon,
  Service,
} from "@/types/domain";

export const initialDbSeed = workspace();
