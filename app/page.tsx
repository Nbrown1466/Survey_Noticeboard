import { EventsPortal } from "./events-portal";
import { curatedEvents } from "@/lib/events";

export default function Home() {
  return <EventsPortal initialEvents={curatedEvents} />;
}
