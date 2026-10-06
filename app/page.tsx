import { EventsPortal } from "./events-portal";
import { cityListings } from "@/lib/events-v2";

export default function Home() {
  return <EventsPortal initialEvents={cityListings} />;
}
