import type { Metadata } from "next";
import Link from "next/link";
import AccountHeader from "./_components/AccountHeader";
import "./account.css";

export const metadata: Metadata = {
  title: {
    default: "Your MusTech account",
    template: "%s | MusTech account",
  },
  description: "Sign in to your MusTech account, see your signed-in devices, and manage your data.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  icons: {
    icon: "/brand/mustech-emblem-trim.png",
    apple: "/brand/mustech-emblem-trim.png",
  },
  openGraph: null,
  twitter: null,
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="acct">
      <AccountHeader />
      <main id="main-content" className="ac-main">
        {children}
      </main>
      <footer className="ac-foot">
        <p>MusTech Group Pte. Ltd., Singapore</p>
        <nav aria-label="Legal">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy-policy">Privacy policy</Link>
        </nav>
      </footer>
    </div>
  );
}
