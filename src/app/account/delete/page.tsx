import type { Metadata } from "next";
import DeleteAccount from "./DeleteAccount";

export const metadata: Metadata = { title: "Delete your account" };

export default function DeletePage() {
  return <DeleteAccount />;
}
