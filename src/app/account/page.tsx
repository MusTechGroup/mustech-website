import type { Metadata } from "next";
import AccountHome from "./AccountHome";

export const metadata: Metadata = { title: { absolute: "Your MusTech account" } };

export default function AccountPage() {
  return <AccountHome />;
}
