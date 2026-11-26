import type { Metadata } from "next";
import Devices from "./Devices";

export const metadata: Metadata = { title: "Signed-in devices" };

export default function DevicesPage() {
  return <Devices />;
}
