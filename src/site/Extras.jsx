import { path } from "../lib/library";
import { episodeList } from "../lib/feed";
import { Video } from "./Media";
import React, { useState, useRef } from "react";
import {
  ArrowUpRight,
  Play,
  Plus,
  Maximize2,
  X,
  Mail,
  Quote,
  Download,
  Headphones,
} from "lucide-react";

import { imageSrc } from "../lib/model";
import { catalog, linkFor, videoId, validMail, entryIssue } from "../lib/catalog";
import "../styles/extras.css";

function Listen({ episode: e }) {
  return (
    e && (
      <a className="extraLink" href={path(e)}>
        <Headphones size={17} />
        {e.title}
      </a>
    )
  );
}
function Photo({ item }) {
  const dialog = useRef();
  const src = imageSrc(item.image) || "/assets/cover.jpg";
  return (
    <>
      <button
        className="enlarge"
        aria-label={"Enlarge " + item.name}
        onClick={() => dialog.current.showModal()}
      >
        <img loading="lazy" src={src} alt={item.name} />
        <Maximize2 />
      </button>
      {item.body && <p>{item.body}</p>}
      <dialog
        ref={dialog}
        aria-label={item.name}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <button aria-label="Close photo" onClick={() => dialog.current.close()}>
          <X />
        </button>
        <img loading="lazy" src={src} alt={item.name} />
        {item.body && <p>{item.body}</p>}
      </dialog>
    </>
  );
}
function Row({ site, type, item, index, play }) {
  const { body, name, url, image, price, rating, email, appearances, value } =
    item;
  const find = (id) => episodeList(site).find((e) => e.id === id);
  const e = find(item.episode);
  const href = linkFor(url);
  const local = href?.startsWith("/assets/");
  const link = (title, style = "extraLink") =>
    href && (
      <a className={style} href={href} download={local || undefined}>
        {title}
        {local ? <Download size={17} /> : <ArrowUpRight size={17} />}
      </a>
    );
  const pic = imageSrc(image) && (
    <img
      className="tilePhoto"
      alt={name}
      src={imageSrc(image)}
      loading="lazy"
    />
  );
  switch (type) {
    case "starter":
    case "collection":
      return e ? (
        <>
          <small>
            {String(index + 1).padStart(2, "0")} · {Math.ceil(e.duration / 60)}{" "}
            min
          </small>
          <div>
            <h3>
              <a href={path(e)}>{e.title}</a>
            </h3>
            {body && <p>{body}</p>}
          </div>
          {play(e)}
        </>
      ) : (
        <p>Episode no longer in the feed.</p>
      );
    case "directory":
      return (
        <>
          {pic || (
            <span className="monogram">
              {name
                .split(/\s+/)
                .map((n) => n[0])
                .join("")
                .slice(0, 2)}
            </span>
          )}
          <h3>{name}</h3>
          {body && <p>{body}</p>}
          {link("Guest profile")}
          {appearances?.map((id) => (
            <Listen key={id} episode={find(id)} />
          ))}
        </>
      );
    case "videos":
      return <Video key={url} item={item} />;
    case "photos":
      return <Photo item={item} />;
    case "reviews":
    case "quotes":
      return (
        <>
          {rating ? (
            <span aria-label={rating + " out of 5 stars"} className="stars">
              {"★".repeat(Number(rating))}
            </span>
          ) : (
            <Quote size={30} />
          )}
          <blockquote>“{body}”</blockquote>
          <strong>{name}</strong>
          {link("Read original")}
          <Listen episode={e} />
        </>
      );
    case "faq":
      return (
        <details>
          <summary>
            {name}
            <Plus />
          </summary>
          <p>{body}</p>
          {link("Learn more")}
        </details>
      );
    case "stats":
      return (
        <>
          <b>{value}</b>
          <strong>{name}</strong>
        </>
      );
    case "merch":
      return (
        <>
          {pic}
          <h3>{name}</h3>
          {price && <strong>{price}</strong>}
          {body && <p>{body}</p>}
          {link("View product", "pill")}
        </>
      );
    case "support":
      return (
        <>
          {body && <p>{body}</p>}
          {link(name, "pill")}
        </>
      );
    case "contact":
      return (
        <>
          <h3>{name}</h3>
          {body && <p>{body}</p>}
          {validMail(email) && (
            <a className="extraLink" href={"mailto:" + email}>
              <Mail size={16} />
              {email}
            </a>
          )}
          {link("Contact online")}
        </>
      );
    case "resources":
    case "pressKit":
      return (
        <>
          <h3>{link(name)}</h3>
          {body && <p>{body}</p>}
          <Listen episode={e} />
        </>
      );
  }
}
export default function Extras({ site, s, play, preview }) {
  const type = s._type;
  return (
    <div className="pc-wrap extra">
      {s.label && <small>{s.label}</small>}
      <h2>{s.title}</h2>
      {s.body && <p>{s.body}</p>}
      <div className="tileGrid">
        {s.items.map((item, index) => {
          const issue = entryIssue(type, item);
          if (issue && !preview) return null;
          return (
            <div key={item._key} id={item._key} className="tile">
              {issue ? (
                <p className="emptyEntry">
                  Finish this {catalog[type].unit} in the editor to see it here.
                </p>
              ) : (
                <Row
                  site={site}
                  type={type}
                  item={item}
                  index={index}
                  play={play}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
