// The shapes of the ledger, for the type notes (JSDoc) in the server's sources.
//
// Nothing here runs: no file requires this one, and there is no build step. An editor reads it, and so does
// `npm run types`, which checks every source that begins with `// @ts-check`. A note in a source names a shape as
// Mench.User, Mench.Chain, Mench.Query and so on:
//
//     /** @param {Mench.Query} q  @param {string} handle  @returns {Promise<number | null>} */
//
// The columns are those of db/schema.sql. PostgreSQL's bigint comes back from `pg` as a string, so an id read from the
// database is a string until the code makes it a number: Mench.Id says so.
declare namespace Mench {
  /** An id as the code may hold it: a number, or the string `pg` answers for a bigint. */
  type Id = number | string;

  /** A row of mench.chains: the ledger itself. Append-only; every other table is a cache of it. */
  interface Chain {
    id: Id;
    time: Date;
    /** The site the chain was written on: a user. */
    domain: Id;
    /** Who wrote it: a member, an AI model, or the site itself. */
    creator: Id;
    /** What kind of chain it is: a user (the type of a link, or the kinds "user" and "post" themselves). */
    type: Id;
    user_in: Id | null;
    user_out: Id | null;
    post_in: Id | null;
    post_out: Id | null;
    /** A place in an order, or a number the type gives a meaning to. */
    num: Id | null;
    /** The chain this one replaces or cancels. Nothing is ever updated or deleted. */
    voids: Id | null;
    /** The only content column. A user's is "@handle\ncover\nname\nbio"; a post's is "#hashtag\nbody". */
    value: string | null;
    /** The app the chain was written through: a user under @apps, or 0. Never a permission. */
    app: Id;
  }

  /** A row of mench.users: a user as it stands now. Its id is the chain that created it and never changes. */
  interface User {
    id: Id;
    /** The chain that holds its current version. */
    version: Id;
    creator: Id;
    /** Can change at any time. Code finds a user by its id, or by the handle it was born with (born.js). */
    handle: string;
    name: string | null;
    cover: string | null;
    bio: string | null;
    /** The live links under this user, counted by type. */
    stats: Record<string, any>;
  }

  /** A row of mench.posts: a post as it stands now. */
  interface Post {
    id: Id;
    version: Id;
    creator: Id;
    hashtag: string;
    /** The message, its first line the title. References are kept as ids ("@3914552"), not as handles. */
    body: string | null;
    stats: Record<string, any>;
  }

  /** A row of mench.links: a live link (its id is its chain's). A link taken back is no longer here. */
  interface Link {
    id: Id;
    type: Id;
    creator: Id;
    user_in: Id | null;
    user_out: Id | null;
    post_in: Id | null;
    post_out: Id | null;
    num: Id | null;
    value: string | null;
  }

  /** How a source asks the database: the rows a statement answers. Handed to a module, never made by it. */
  type Query = (sql: string, args?: any[]) => Promise<any[]>;

  /** The member a request is made by, once signed in. */
  interface Member {
    id: number;
    /** An active human who holds the superpower of Ideation, read from the ledger. */
    admin?: boolean;
    [more: string]: any;
  }

  /** The site a request is for: one for each domain, itself a user on the ledger. */
  interface Site {
    id: number;
    handle: string;
    name: string;
    [more: string]: any;
  }

  /** A line for the log. */
  type Log = (line: string) => void;
}
