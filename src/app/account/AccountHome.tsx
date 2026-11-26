"use client";

import Link from "next/link";
import { ArrowUpRight, HandHeart, Link2, Mail, RectangleEllipsis, Trash2 } from "lucide-react";
import { formatDay, type Me } from "./_lib/api";
import AccountShell from "./_components/AccountShell";
import LoadError from "./_components/LoadError";
import { Skeleton, STROKE } from "./_components/ui";
import { useSignedIn } from "./_components/useSignedIn";

export default function AccountHome() {
  const { load, retry } = useSignedIn<Me>("/me");

  return (
    <AccountShell active="home">
      {load.state === "loading" ? <HomeSkeleton /> : null}
      {load.state === "error" ? <LoadError what="your account" message={load.message} onRetry={retry} /> : null}
      {load.state === "ready" ? <Home me={load.data} /> : null}
    </AccountShell>
  );
}

function Home({ me }: { me: Me }) {
  const notices = Array.isArray(me.notices) ? me.notices : [];
  const changed = formatDay(me.password_changed_at);
  const initial = (me.initial || me.name?.trim()[0] || me.email[0] || "").toUpperCase();

  return (
    <div className="ac-rise">
      <div className="ac-hello">
        <div className="ac-avatar" aria-hidden="true">
          {initial}
        </div>
        <div style={{ minWidth: 0 }}>
          <h1>{me.name || me.email}</h1>
          {me.name ? <p>{me.email}</p> : null}
        </div>
      </div>

      {notices.length > 0 ? (
        <section className="ac-group" aria-labelledby="g-notice">
          <h2 id="g-notice">{notices.length === 1 ? "A notice you look after" : "Notices you look after"}</h2>
          <ul className="ac-rows">
            {notices.map((n, i) => {
              const ends = formatDay(n.ends_on);
              return (
                <li className="ac-row" key={i}>
                  <HandHeart className="ac-ic" strokeWidth={STROKE} style={{ color: "var(--olive)" }} aria-hidden="true" />
                  <div>
                    <div className="ac-t">Family notice on jenazah.sg</div>
                    {ends ? <div className="ac-s">It stays up until {ends}.</div> : null}
                  </div>
                  <a className="ac-act" href="https://www.jenazah.sg" target="_blank" rel="noopener noreferrer">
                    Open
                    <ArrowUpRight className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
                    <span className="ac-sr"> (opens jenazah.sg in a new tab)</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="ac-group" aria-labelledby="g-jumpstart">
        <h2 id="g-jumpstart">Jumpstart</h2>
        <ul className="ac-rows">
          <li className="ac-row">
            <Link2 className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            {me.jumpstart?.connected ? (
              <div>
                <div className="ac-t">Connected</div>
                <div className="ac-s">Your Jumpstart purchase is linked to this account.</div>
              </div>
            ) : (
              <div>
                <div className="ac-t">Not connected yet</div>
                <div className="ac-s">If you bought Jumpstart, you will connect it here with the email you used.</div>
              </div>
            )}
            <span />
          </li>
        </ul>
      </section>

      <section className="ac-group" id="sign-in" aria-labelledby="g-signin">
        <h2 id="g-signin">How you sign in</h2>
        <ul className="ac-rows">
          <li className="ac-row">
            <RectangleEllipsis className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            <div>
              <div className="ac-t">Password</div>
              {changed ? <div className="ac-s">Changed {changed}</div> : null}
            </div>
            <Link className="ac-act" href="/account/forgot">
              Change<span className="ac-sr"> your password</span>
            </Link>
          </li>
          <li className="ac-row">
            <Mail className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            <div>
              <div className="ac-t">Email</div>
              <div className="ac-s" style={{ overflowWrap: "anywhere" }}>
                {me.email}
              </div>
            </div>
            <span />
          </li>
        </ul>
      </section>

      <section className="ac-group" id="your-data" aria-labelledby="g-data">
        <h2 id="g-data">Your data</h2>
        <ul className="ac-rows">
          <li className="ac-row">
            <Trash2 className="ac-ic" strokeWidth={STROKE} aria-hidden="true" />
            <div>
              <div className="ac-t">Delete your account</div>
              <div className="ac-s">Removes you from every MusTech product.</div>
            </div>
            <Link className="ac-act ac-act-red" href="/account/delete">
              Delete<span className="ac-sr"> your account</span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div aria-busy="true">
      <span className="ac-sr">Loading your account</span>
      <div className="ac-hello">
        <Skeleton w={52} h={52} round />
        <div style={{ display: "grid", gap: 8, flex: 1 }}>
          <Skeleton w="45%" h={22} />
          <Skeleton w="60%" h={14} />
        </div>
      </div>
      {[2, 2, 1].map((rows, g) => (
        <div className="ac-group" key={g}>
          <div style={{ marginBottom: 10 }}>
            <Skeleton w={140} h={14} />
          </div>
          <div className="ac-rows">
            {Array.from({ length: rows }, (_, r) => (
              <div className="ac-row" key={r}>
                <Skeleton w={22} h={22} />
                <div style={{ display: "grid", gap: 6 }}>
                  <Skeleton w="40%" h={14} />
                  <Skeleton w="70%" h={12} />
                </div>
                <span />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
