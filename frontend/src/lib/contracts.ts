export type Profile = { id: string; email: string; role: "ADMIN" | "EMPLOYEE" };
export const resourceTypes = {
  ROOM: "Sala de reunião",
  EQUIPMENT: "Equipamento",
  WORKSTATION: "Estação de trabalho",
} as const;
export type ResourceType = keyof typeof resourceTypes;
export type Resource = {
  id: string;
  name: string;
  type: ResourceType;
  active: boolean;
};
export type Reservation = {
  id: string;
  resourceId: string;
  startsAt: string;
  endsAt: string;
  cancelledAt: string | null;
  resource: { name: string };
};
