import type { Metadata } from "next";
import CreateAccount from "./CreateAccount";

export const metadata: Metadata = { title: "Create your account" };

export default function CreatePage() {
  return <CreateAccount />;
}
