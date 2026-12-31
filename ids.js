// @ts-check
// https://mench.com/@12274 Entities
// The entities this code knows by their number, each named here and nowhere else. What Mench is, in full: https://mench.com/about
'use strict';
/* Every interaction is written and read by a few of these, and the number of an entity never changes, whatever it is called. So whoever needs one takes
   it from here by its name, `const { INCLUDE, REMOVAL } = require('./ids')`, and no other file types a number of one (ids.test.js). A name says what the
   entity is; what it is called today is Mench's to say. Most came with Mench from the platform before this one. An entity made since is
   never added: it is found by the handle it was born with (born.js), so this list only gets shorter.

   A few are asked for by a name that is not the one they were born with (`CALLED`): what each was called at first says a word Mench has no use for any more,
   and a birth never changes. born.js finds them by their number, and says the name here wherever a birth is asked for.

   What stands here the site reads, so it stays on Mench: nobody deletes one of them (`all`, which apps/31912.js asks). */
const ID = {
  // what an interaction writes: an entity, an intent, or the end of an earlier interaction
  ENTITY: 12274, INTENT: 12273, REMOVAL: 44395,
  // the fields of an interaction
  INTERACTION_ID: 4367, INTERACTION_TIME: 4362, INTERACTION_TYPE: 4593, INTERACTION_DOMAIN: 14870, INTERACTION_CREATOR: 4364, INTERACTION_UP: 4366, INTERACTION_DOWN: 4429, INTERACTION_LEFT: 4368, INTERACTION_RIGHT: 4369, INTERACTION_NUMBER: 4370, INTERACTION_VALUE: 4372,
  // the four kinds of link, and what Stats counts beside them
  FOLLOWS: 32292, VIEWS: 31777, MENTIONS: 13550, IDEAS: 4486, INTERACTIONS: 4341, NODES: 28956, LINKS: 31770,

  // a link between two entities: placed under, or a member's own press
  INCLUDE: 4230, PIN_ENTITY: 41011, FOLLOW: 3453406, SUBSCRIBE: 32486, MUTE: 42580, BLOCK: 3484679, REPORT_ENTITY: 3464720, SEEN_ENTITY: 44176, LISTED_ENTITY: 3459270, LOCATE_ENTITY: 42335, SEEN_APP: 14067,
  // an entity an intent names: spoken of, given it, told of it, or among those who read it
  MENTION: 31835, PIN: 34513, GRANT: 3453361, ENTITY_INCLUDE: 7545, ENTITY_NOTIFY: 10573,
  INCLUDES_ANY: 27984, INCLUDES_ALL: 43513, EXCLUDES_ANY: 43514, EXCLUDES_ALL: 26600, VIEWED_ANY: 40791, VIEWED_ALL: 44161, UNVIEWED_ANY: 40793, UNVIEWED_ALL: 44162,
  // the lists that say which types close an intent, and which of those keep out (limits.js)
  ENTITY_FILTERS: 43006, INTENT_FILTERS: 40792, EXCLUSIONS: 40984,
  // an intent another leads to, answers or warns of; and what a member does with one
  NEXT: 4228, REPLY: 31834, WARNING: 42337, SEEN_INTENT: 1309378, LISTED_INTENT: 3112531, LIKE: 42292, DISLIKE: 31840, SAVE: 12896, REPORT_INTENT: 3464734,
  START: 4235, WENT: 4559, SKIP: 31022, CHOOSE: 7712, INVOICED: 44245, PAID: 26595,
  // an email and a text that went out, to whom and which: among the interactions alone, in no cache (mench.rests, db/schema.sql)
  SENT_EMAIL: 29399, SENT_SMS: 27676,

  // what an intent asks for (@HumanReplies), and what is asked with it
  FORMS: 4737, SINGLE: 6684, MULTI: 7231, TEXT: 6683, NUMBER: 31794, DATE: 30350, URL: 42915, FILE: 7637, FILE_AND_TEXT: 42994, REQUIRED: 28239,
  INVOICE: 43758, TICKET: 26560, PRICE: 26562, CURRENCIES: 26661, DUE: 44378, LEAST_NOW: 44379, NO_REFUNDS: 30615, MOST_EACH: 29651, LEAST_EACH: 31008, STOCK: 26189,

  // who somebody is, and what they may do
  EMAIL: 3288, PHONE: 4783, GUEST: 14068, ACTIVE: 4430, HUMANS: 30820, SUPERPOWERS: 10957, IDEATION: 10939, ANIMALS: 12279, OLD_POWERS: 6402,
  NOTIFY: 28904, UNTIL_BACK: 26583,
  // sites, apps and AI models
  MENCH: 2738, APPS: 6287, STATS: 33292, AI_APPS: 3467924, TOP_MODELS: 3467947, CLAUDE: 3467909, CHATGPT: 42858, GROK: 3423948, GEMINI: 3455007, AIRBNB: 19976, BOOKING: 30372, VRBO: 30373,
  INPUTS_NOTHING: 42922, INPUTS_ENTITY: 42905, INPUTS_INTENT: 42911, INPUTS_TWO_INTENTS: 44329, INPUTS_BOTH: 44330, INPUTS_EITHER: 3460085,
  // fields that once held a secret of the server
  OLD_TWILIO_TOKEN: 30860, OLD_TWILIO_SID: 30859, OLD_PAYPAL_SECRET: 44355, OLD_PAYPAL_ID: 44354,

  // the settings of the platform, and of a site
  SETTINGS: 6404, PER_PAGE: 11064, CODE_SECONDS: 11065, NAME_MAX: 6197, NAME_MIN: 12232, EMAIL_US: 28614, BACKGROUND: 28621, BLACK_FONT: 30984, HEAD_FONT: 14506, BODY_FONT: 29700, FONT_SIZE: 13491, GOOGLE_FONT: 29711, CSS_FONT: 29763,
  // the menus of an entity and of an intent, and the dropdowns
  ENTITY_MENU: 31916, INTENT_MENU: 31890, ENTITY_ORDER: 32596, INTENT_ORDER: 26005, EVEN_EMPTY: 42945, FOLLOWINGS: 42279, FOLLOWERS: 42373, REPLIES: 11019,
  DROPDOWNS: 14980, INTENT_DROPDOWN: 11047, INTENT_LINK_DROPDOWN: 14955, INTENT_VIEW_DROPDOWN: 32069, INTENT_ENTITY_DROPDOWN: 28787, ENTITY_DROPDOWN: 12887, ENTITY_LINK_DROPDOWN: 14956, ENTITY_VIEW_DROPDOWN: 32070, ENTITY_INTENT_DROPDOWN: 28792,
  ENTITY_EDITOR: 31912, INTENT_EDITOR: 31911, TREE_MAP: 44335, UNLINK: 10673, DELETE_ENTITY: 42649, DELETE_INTENT: 42648, HISTORY: 3445693,
  // what is done to many at once
  MANY_ENTITIES: 4997, MANY_INTENTS: 12589, PLACE_UNDER: 5981, TAKE_FROM_UNDER: 5982, NAME_PREFIX: 4998, NAME_SUFFIX: 4999, NAME_REPLACE: 5000, COVER_ALL: 5943, COVER_REPLACE: 10625, COVER_IF_NONE: 12318, ADD_REFERENCE: 12591, DROP_REFERENCE: 12592,

  // the fields of an entity, by what they hold
  DYNAMIC_ENTITIES: 42178, PROFILES: 42145, FORM_SETTINGS: 42179, UNIVERSAL: 42776, UNEDITABLE: 32145, HTML_TYPES: 42291, MAX_FIELDS: 42206,
  DATA_TYPES: 4592, ALL_TYPES: 3455311, CHOICE_TYPES: 42188, DATA_TEXT: 4255, DATA_URL: 4256, DATA_DECIMAL: 4319, DATA_PERCENT: 42947, DATA_TIME: 4318, DATA_DATE: 43939, DATA_EMAIL: 32097, DATA_PHONE: 42181, DATA_BOOLEAN: 43940, DATA_SINGLE: 33331, DATA_MULTI: 33332,
  IMAGE: 4260, VIDEO: 4258, AUDIO: 4259, LANGUAGES: 3287,
  // what Stats and Sheets read
  INTENT_FORMS: 3470619, ENTITY_GROUPS: 3465306, BY_MEMBERS: 3469913, MENTION_OF: 42252, PLACED_BY: 13548, ORGANIZATIONS: 7315, ADD_UP: 39609, SHEET_INTENTS: 2108854, SHEET_ENTITIES: 2108865
};
/* The entities whose names the page shows (server.js, WORDS), by what its code calls each: the ones above, and those it only names. One made since is
   a name in WORDS itself, with a 0 for its number. */
const WORDS = {
  Superpowers: ID.SUPERPOWERS, AllAIAgents: ID.TOP_MODELS, Messages: 3541686, AIApps: ID.AI_APPS, Media: 12524, FileUpload: ID.FILE, Image: ID.IMAGE,
  Video: ID.VIDEO, Search: 7256, stats: ID.STATS, login: 4269, logout: 7291, apps: ID.APPS, NewIdea: 44403, NewEntity: 42819, username: ID.NAME_MAX, entityhandle: 32338, EntityBio: 3423966,
  IdeaEditor: ID.INTENT_EDITOR, EntityEditor: ID.ENTITY_EDITOR, SeeMore: 14538, interactions: ID.INTERACTIONS, history: ID.HISTORY, doc: 44348, JSON: 44184, sheet: 13790, NextStep: 26104, start: ID.START,
  Skip: ID.SKIP, Required: ID.REQUIRED, TreeMap: ID.TREE_MAP, Youre100Done: 14730, Back: 12991, Save: ID.SAVE, EditProfile: 42246, Home: 14565, LoginCode: 32078, EmailAddress: ID.EMAIL,
  Phone: ID.PHONE, intents: ID.INTENT, entities: ID.ENTITY, nodes: ID.NODES, links: ID.LINKS, removal: ID.REMOVAL, memory: 4527, Followings: ID.FOLLOWINGS,
  Followers: ID.FOLLOWERS, Views: ID.VIEWS, Mentions: ID.MENTIONS, Ideas: ID.IDEAS, Follows: ID.FOLLOWS, Quoted: ID.REPLIES, entitycover: 6198, interactionvalue: ID.INTERACTION_VALUE,
  interactionnumber: ID.INTERACTION_NUMBER, interactiontype: ID.INTERACTION_TYPE, interactionup: ID.INTERACTION_UP, interactiondown: ID.INTERACTION_DOWN, ApplyChanges: 14039, Updated: 14424,
  LinkEntity: 26013, Unlink: ID.UNLINK, FilterBy: 32599, SortBy: 32598, ExcludesAny: ID.EXCLUDES_ANY, VoteUp: ID.LIKE, Follow: ID.FOLLOW,
  Subscribe: ID.SUBSCRIBE, Mute: ID.MUTE, Block: ID.BLOCK, ReportEntity: ID.REPORT_ENTITY, ReportIntent: ID.REPORT_INTENT, PublicReply: ID.REPLY, CommunityNotes: ID.WARNING
};
const CALLED = {
  Interactions: ID.INTERACTIONS, InteractionApp: 5736777, HiddenLinks: 3896226, ArchivedInteractions: 7979273, APINumbers: 3901699, AppFactsOnMench: 7929630, QuietSecondsBetweenAgents: 7885640,
  InteractionOrders: 7756321, InteractionOrdersNewestFirst: 7756323, InteractionOrdersOldestFirst: 7756325, InteractionOrdersLatestFirst: 7756327, InteractionOrdersEarliestFirst: 7756329, InteractionOrdersLongestFirst: 7756331,
  InteractionStanding: 7756333, InteractionStandingAny: 7756335, InteractionStandingNoItStillStands: 7756337, InteractionStandingYesALaterOneTookItsPlace: 7756339,
  TestInteractionsRead: 3904968, TestInteractionWriter: 3904970, TestNewestInteraction: 3904972, TestInteractionsKept: 5703753, TestInteractionsCopied: 7880111, TestInteractionCaches: 7880113, TestInteractionsNameTheirApp: 7936846
};
module.exports = { ...ID, WORDS, CALLED, all: [...new Set([...Object.values(ID), ...Object.values(WORDS), ...Object.values(CALLED)])] };
