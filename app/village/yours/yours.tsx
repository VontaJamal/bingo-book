"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useMemo, useState, useTransition } from "react";
import { profileHref } from "../../../lib/site";
import { arrange, type Group, isSort, MOST_GROUP_NAME, MOST_GROUPS, type Neighbor, type SavedGroup, type SaveGroup, type Sort, SORTS, type Villager } from "../../../lib/your-village";
import { PageSearch } from "../../browse/page-search";
import { useBusy } from "../../click-feedback";
import { Sure } from "../../club/sure";
import { Asked, Asks, SmallFour } from "../../connect/villagers";
import { useInto } from "../../side";
import { SiteNav } from "../../site-nav";

const FAILED = "That didn’t save. Try again.";

const send = (method: "POST" | "DELETE", body: SaveGroup | SavedGroup) =>
  fetch("/api/village/groups", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);

/** Who someone is, in a list. */
const About = ({ who: { name, four, likes } }: { who: Neighbor }) => <>
  <SmallFour four={four} />
  <span className="about">
    <span className="name">{name}</span>
    {likes > 0 && <span className="likes">{likes === 1 ? "1 show you both like" : `${likes} shows you both like`}</span>}
  </span>
</>;

interface Props {
  asks: Villager[];
  asked: Villager[];
  people: Neighbor[];
  groups: Group[];
}

export function YourVillage({ asks, asked, people, groups }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const isPaper = useInto() === "manga";
  const [find, setFind] = useState("");
  const [sort, setSort] = useState<Sort>(() => { const first = params.get("sort"); return isSort(first) ? first : "newest"; });
  const [groupId, setGroupId] = useState(() => params.get("group"));
  /** The group that's being made or changed, and who's picked for it so far. */
  const [editing, setEditing] = useState<SaveGroup | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const [failure, setFailure] = useState("");
  const isBusy = isSending || isLoading;
  useBusy(isBusy);

  const group = groups.find(({ id }) => id === groupId);
  const isAlike = people.some(({ likes }) => likes > 0);
  const shown = useMemo(() => arrange(people, { find, sort, only: editing ? undefined : group?.handles }), [people, find, sort, editing, group]);
  const picked = new Set(editing?.handles);

  /** Keeps it in the address too, so it's still like this after going to someone's profile and back. */
  const show = (next: { sort?: Sort; group?: string | null }) => {
    const now = { sort, group: groupId, ...next };
    setSort(now.sort);
    setGroupId(now.group);
    const address = new URLSearchParams({ ...(now.sort !== "newest" && { sort: now.sort }), ...(now.group && { group: now.group }) });
    history.replaceState(null, "", address.size > 0 ? `?${address}` : location.pathname);
  };
  const edit = (next: SaveGroup | null) => { setEditing(next); setFind(""); setFailure(""); };
  const toggle = (handle: string) => setEditing((now) => now && { ...now, handles: now.handles.includes(handle) ? now.handles.filter((one) => one !== handle) : [...now.handles, handle] });

  const change = async (method: "POST" | "DELETE", body: SaveGroup | SavedGroup) => {
    if (isBusy) return;
    setIsSending(true);
    setFailure("");
    const response = await send(method, body);
    setIsSending(false);
    if (!response?.ok) {
      setFailure(response?.status === 409 ? `You can have up to ${MOST_GROUPS} groups.` : FAILED);
      return;
    }
    show({ group: method === "POST" ? ((await response.json()) as SavedGroup).id : null });
    // The editor stays until the page knows, so the group doesn't flash its old self.
    startLoading(() => { router.refresh(); edit(null); });
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (editing) void change("POST", editing);
  };

  const isEmpty = people.length === 0;
  return (
    <div className={`manga me yours ${isPaper ? "paper" : ""}`}>
      <SiteNav />
      <main>
        <header><h1>Your Village{!isEmpty && <> <span className="count">{people.length}</span></>}</h1></header>

        {asks.length > 0 && !editing && (
          <section aria-labelledby="asks" className="villagers">
            <h2 id="asks">{asks.length === 1 ? "Wants to connect with you" : `${asks.length} want to connect with you`}</h2>
            <ul>{asks.map((who) => <Asks key={who.handle} who={who} />)}</ul>
          </section>
        )}

        {isEmpty ? <p className="nobody">Nobody yet. Open someone in the Village and press Connect.</p> : (
          <section aria-label={editing ? "Pick people" : group?.name ?? "Everyone"} className="villagers">
            {!editing && (
              <div className="chips groups" role="group" aria-label="Groups">
                <button type="button" aria-pressed={!group} onClick={() => show({ group: null })}>Everyone <b>{people.length}</b></button>
                {groups.map(({ id, name, handles }) => <button key={id} type="button" aria-pressed={id === group?.id} onClick={() => show({ group: id })}>{name} <b>{handles.length}</b></button>)}
                {groups.length < MOST_GROUPS && <button type="button" className="new" onClick={() => edit({ name: "", handles: [] })}>+ New group</button>}
              </div>
            )}

            {editing && (
              <form id="group" className="naming" onSubmit={save}>
                <label>
                  {editing.id ? "Group name" : "Name your group"}
                  <input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} maxLength={MOST_GROUP_NAME} pattern=".*\S.*" autoComplete="off" autoFocus required aria-describedby="group-private" />
                </label>
                <p id="group-private">Like Family or Work. Only you see your groups. Now pick who’s in it.</p>
              </form>
            )}

            <div className="tools">
              <PageSearch label="Find a villager by name" placeholder="Name" value={find} onChange={(event) => setFind(event.target.value)} autoComplete="off" spellCheck={false} enterKeyHint="search" />
              <div className="chips" role="group" aria-label="Order">
                {(Object.keys(SORTS) as Sort[]).filter((one) => one !== "alike" || isAlike).map((one) => <button key={one} type="button" aria-pressed={one === sort} onClick={() => show({ sort: one })}>{SORTS[one]}</button>)}
              </div>
              {group && !editing && <button type="button" className="quiet" onClick={() => edit({ ...group })}>Edit {group.name}</button>}
            </div>
            <p role="status" className="sr-only">{find && `${shown.length} found`}</p>

            {shown.length > 0 ? (
              <ul className="everyone">
                {shown.map((who) => (
                  <li key={who.handle}>
                    {editing
                      ? <label><input type="checkbox" checked={picked.has(who.handle)} onChange={() => toggle(who.handle)} /><About who={who} /></label>
                      : <Link href={profileHref(who.handle)} prefetch={false}><About who={who} /></Link>}
                  </li>
                ))}
              </ul>
            ) : <p className="nobody">{find ? `Nobody here is called “${find.trim()}”.` : "Nobody is in this group yet."}</p>}

            {editing && (
              <div className="saving">
                <button type="submit" form="group" className="go" aria-disabled={isBusy}>{isBusy ? "Saving…" : editing.id ? "Save" : "Make group"}</button>
                <span>{picked.size} picked</span>
                <button type="button" className="quiet" disabled={isBusy} onClick={() => edit(null)}>Cancel</button>
                {editing.id && <Sure ask="Delete this group? Everyone stays in your village." yes="Delete it" isBusy={isBusy} onYes={() => void change("DELETE", { id: editing.id! })}>Delete group</Sure>}
                <span role="alert">{failure}</span>
              </div>
            )}
          </section>
        )}

        {asked.length > 0 && !editing && (
          <section aria-labelledby="asked" className="villagers">
            <h2 id="asked">Waiting for their answer</h2>
            <ul>{asked.map((who) => <Asked key={who.handle} who={who} />)}</ul>
          </section>
        )}
        {!editing && <Link href="/village" className="all">Find other villagers</Link>}
      </main>
    </div>
  );
}
