import React from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { policyFor } from "../lib/policyDefaults";
import { safe } from "../lib/model";

export default function Privacy({ site }) {
  const { title, updated, intro, sections, email } = policyFor(site);
  const instagram = safe(site.links?.instagram);
  return (
    <div className="pc-wrap detail policy">
      <a href="/">
        <ArrowLeft size={18} /> Back to the show
      </a>
      {updated && (
        <small>
          Last updated{" "}
          <time dateTime={updated}>
            {new Date(updated + "T12:00:00Z").toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "UTC",
            })}
          </time>
        </small>
      )}
      <h1>{title}</h1>
      <p className="lead">{intro}</p>
      {sections.map(({ _key, heading, body }) => (
        <section key={_key} id={"policy-" + _key}>
          <h2>{heading}</h2>
          <p>{body}</p>
        </section>
      ))}
      <div className="contact">
        {email ? (
          <a href={"mailto:" + email}>
            {email} <ArrowUpRight />
          </a>
        ) : (
          instagram && (
            <a href={instagram}>
              Contact the show on Instagram <ArrowUpRight />
            </a>
          )
        )}
      </div>
    </div>
  );
}
