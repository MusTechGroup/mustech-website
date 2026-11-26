import type { Metadata } from "next";
import Forgot from "./Forgot";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPage() {
  return <Forgot />;
}
