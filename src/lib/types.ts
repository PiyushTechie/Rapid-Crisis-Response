export type EmergencyType = "Medical" | "Fire" | "Security";

export interface Incident {
  id?: string;
  type: EmergencyType;
  location: { lat: number; lng: number };
  status: "Active" | "Acknowledged" | "Dispatched" | "Resolved";
  createdAt: any; // Firebase Timestamp or Date
  userId: string;
}
