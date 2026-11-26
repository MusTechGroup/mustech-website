import type { Metadata } from "next";
import Confirm from "./Confirm";

export const metadata: Metadata = { title: "Check your email" };

export default function ConfirmPage() {
  return <Confirm />;
}
