import { useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { mountRooms } from "../lib/roomsEngine";

type Props = { initialTab?: "rooms" | "classroom" };

/** Dashboard kartı: sesli/görüntülü odalar + görüntülü dershane (WebRTC). */
export default function RoomsPanel({ initialTab = "rooms" }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { user, offlineGuestName } = useAuth();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const displayName = user?.displayName?.trim()
      || (user?.email ? user.email.split("@")[0] : "")
      || offlineGuestName
      || "Öğrenci";
    const dispose = mountRooms(root, { initialTab, name: displayName });
    return () => dispose();
  }, [user, offlineGuestName, initialTab]);

  return <div ref={rootRef} className="rooms-engine-root" />;
}
