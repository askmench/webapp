// https://mench.com/@4341 Interactions
// The shapes of Mench, for the type notes (JSDoc) in the server's sources.
//
// Nothing here runs: no file requires this one, and there is no build step. An editor reads it, and so does
// `npm run types`, which checks every source that begins with `// @ts-check`. A note in a source names a shape as
// Mench.Entity, Mench.Interaction, Mench.Query and so on:
//
//     /** @param {Mench.Query} q  @param {string} handle  @returns {Promise<number | null>} */
//
// The columns are those of db/schema.sql. PostgreSQL's bigint comes back from `pg` as a string, so an id read from the
// database is a string until the code makes it a number: Mench.Id says so.
declare namespace Mench {
  /** An id as the code may hold it: a number, or the string `pg` answers for a bigint. */
  type Id = number | string;

  /** A row of mench.interactions: one thing that happened on Mench. Append-only; every other table is a cache of it. */
  interface Interaction {
    id: Id;
    time: Date;
    /** The site the interaction was written on: an entity. */
    entity_domain: Id;
    /** Who wrote it: a member, an AI model, or the site itself. */
    entity_creator: Id;
    /** What kind of interaction it is: an entity (the type of a link, or the kinds "entity" and "intent" themselves). */
    entity_type: Id;
    /** The app the interaction was written through: an entity under @apps, or 0. Never a permission. */
    entity_app: Id;
    entity_in: Id | null;
    entity_out: Id | null;
    intent_in: Id | null;
    intent_out: Id | null;
    /** A place in an order, or a number the type gives a meaning to. */
    num: Id | null;
    /** The interaction this one takes the place of, or takes away. Nothing is ever updated or deleted. */
    replaces: Id | null;
    /** The only content column. An entity's is "@handle\ncover\nname\nbio"; an intent's is "#hashtag\nbody". */
    value: string | null;
  }

  /** A row of mench.active_entities: an entity as it stands now. Its id is the interaction that created it and never changes. */
  interface Entity {
    id: Id;
    /** The interaction that holds its current version. */
    version: Id;
    entity_creator: Id;
    /** Can change at any time. Code finds an entity by its id, or by the handle it was born with (born.js). */
    handle: string;
    name: string | null;
    cover: string | null;
    bio: string | null;
    /** The live links under this entity, counted by type. */
    stats: Record<string, any>;
  }

  /** A row of mench.active_intents: an intent as it stands now. */
  interface Intent {
    id: Id;
    version: Id;
    entity_creator: Id;
    hashtag: string;
    /** The message, its first line the title. References are kept as ids ("@3914552"), not as handles. */
    body: string | null;
    stats: Record<string, any>;
  }

  /** A row of mench.active_links: a live link (its id is its interaction's). A link taken back is no longer here. */
  interface Link {
    id: Id;
    entity_type: Id;
    entity_creator: Id;
    entity_in: Id | null;
    entity_out: Id | null;
    intent_in: Id | null;
    intent_out: Id | null;
    num: Id | null;
    value: string | null;
  }

  /** How a source asks the database: the rows a statement answers. Handed to a module, never made by it. */
  type Query = (sql: string, args?: any[]) => Promise<any[]>;

  /** The member a request is made by, once signed in. */
  interface Member {
    id: number;
    /** An active human who holds the superpower of Ideation, read from Mench. */
    admin?: boolean;
    [more: string]: any;
  }

  /** The site a request is for: one for each domain, itself an entity on Mench. */
  interface Site {
    id: number;
    handle: string;
    name: string;
    [more: string]: any;
  }

  /** A line for the log. */
  type Log = (line: string) => void;
}
