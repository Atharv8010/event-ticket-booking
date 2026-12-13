export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: "CONFIRMED" | "CANCELLED";
}

export interface BookingWithEvent extends Booking {
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
  };
}