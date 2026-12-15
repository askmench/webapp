// @ts-check
// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter), as it was named on 15 December 2026. Until then this file was catalog.js.
// The catalogue of connectors that can be asked for (Shervin, 11 December 2026).
//
// "I want to add them all as a placeholder user to the MENCH ledger and to the connectors ... they should not be fully
// wired in. Users can request each connector when they click on it." These are the 100 most used connections of Claude's
// own marketplace and 89 apps of the hospitality trade, less the ones Connectors listed already and the ones both lists
// name: each a user on the ledger, in the group it belongs to, with its maker's own picture as its cover and a
// description that says what connecting it would be good for and what would pass between it and Mench.
//
// None of them is read from yet. A member who chooses one enters what is asked, the connection is kept and shows as
// Initiating, and the first request for an app writes a task for the site's administrators, due that day, to review it
// and have its connector built (apps/3900164.js, keep; server.js). What each is asked: the key or token its maker gives an
// account, where it gives one ('k'), and what the member needs from it; an app a member signs in to at its maker, or one
// that needs no account, is asked only what the member needs from it ('s').
//
// [handle, name, the maker's own address (its picture is taken from there), 'k' or 's', what it is and what would pass]
'use strict';

// The groups these add, after the ones apps/3900164.connectors.js lists: [handle, name, cover, what it is]
const LISTS = [
  ['BookingChannels', 'Booking Channels', 'far fa-globe', 'The sites guests book on, and the systems that feed them: bookings, guest messages and reviews at their source.'],
  ['RevenueApps', 'Pricing & Revenue Apps', 'far fa-chart-line', 'The tools that set nightly prices and say how a market is doing.'],
  ['OperationsApps', 'Cleaning & Maintenance Apps', 'far fa-broom', 'The tools that schedule cleans, inspections and repairs, and the staff who do them.'],
  ['AccessApps', 'Locks & Access Apps', 'far fa-key', 'Smart locks and key services: a door code for every booking, and a record of who came and went.'],
  ['SmartHomeApps', 'Sensors & Smart Home Apps', 'far fa-house-signal', 'Noise, occupancy and climate sensors, thermostats and guest Wi-Fi.'],
  ['ScreeningApps', 'Screening & Protection Apps', 'far fa-shield-halved', 'Guest verification, damage protection and insurance claims.'],
  ['GuestExperienceApps', 'Guest Experience Apps', 'far fa-bell-concierge', 'Guest apps, online check-in, guidebooks and upsells.'],
  ['ReviewApps', 'Reviews & Reputation Apps', 'far fa-star', 'Where guest reviews from every site are gathered and answered.'],
  ['SupportApps', 'Support & Meeting Apps', 'far fa-headset', 'Help desks, shared inboxes, and the tools that record and schedule meetings.'],
  ['CRMApps', 'CRM & Marketing Apps', 'far fa-bullhorn', 'Contacts, deals, email campaigns, search and social marketing.'],
  ['FileApps', 'Files & Docs Apps', 'far fa-folder-open', 'Where a team keeps its files, documents, tables, forms and agreements.'],
  ['ProjectApps', 'Tasks & Project Apps', 'far fa-list-check', 'Boards, projects and to-do lists a team already runs on.'],
  ['AutomationApps', 'Automation Apps', 'far fa-bolt', 'The tools that pass data between thousands of other apps.'],
  ['DesignApps', 'Design & Media Apps', 'far fa-palette', 'Design, diagrams, presentations, video and voice.'],
  ['DataApps', 'Data & Analytics Apps', 'far fa-database', 'Data warehouses and the tools that measure a product or a campaign.'],
  ['ResearchApps', 'Research & Knowledge Apps', 'far fa-book-open', 'Web search, scientific literature, market data and reference material an AI app can read.'],
  ['StaffingApps', 'Staffing Apps', 'far fa-user-clock', 'Shifts, time clocks, payroll and hiring.'],
  ['WebsiteApps', 'Website & Commerce Apps', 'far fa-store', 'Direct booking sites, online stores and the sites behind them.'],
  ['LifestyleApps', 'Travel & Lifestyle Apps', 'far fa-plane', 'Flights, music and fitness: what a person, more than a business, connects.'],
  // (with the second part of the catalogue, 12 December: restaurants, events and tours had no group)
  ['DiningApps', 'Dining, Events & Activities Apps', 'far fa-utensils', 'Restaurant tills and reservations, event sales and venues, tours and activities.'],
];

const APPS = {
  BookingChannels: [
    ['Airbnb', 'Airbnb', 'airbnb.com', 's', 'The largest short-term rental site. Useful for reading bookings, guest messages and reviews at their source. Would bring in listings, reservations, guests, message threads and reviews; could send replies and review responses. Airbnb opens its API to approved partners only.'],
    ['Bookingcom', 'Booking.com', 'booking.com', 's', 'The largest hotel and apartment booking site. Would bring in properties, reservations, guest messages and reviews; could send replies to guests. Booking.com opens its API to approved connectivity partners only.'],
    ['Vrbo', 'Vrbo', 'vrbo.com', 's', 'Expedia Group\'s vacation rental site. Would bring in listings, reservations, guest messages and reviews; could send replies. Open to approved partners only.'],
    ['Expedia', 'Expedia', 'expedia.com', 's', 'Expedia Group\'s travel sites. Would bring in properties, reservations and reviews for hotels and rentals listed there. Open to approved partners only.'],
    ['Agoda', 'Agoda', 'agoda.com', 's', 'A booking site strong across Asia. Would bring in properties, reservations and reviews. Open to approved partners only.'],
    ['Tripadvisor', 'Tripadvisor', 'tripadvisor.com', 'k', 'Traveller reviews and rankings. Useful for watching what guests say in public. Would bring in a property\'s reviews, ratings and questions; could send management responses.'],
    ['GoogleBusinessProfile', 'Google Business Profile', 'business.google.com', 's', 'How a business appears on Google Search and Maps. Would bring in locations, reviews and questions; could send review replies and updates to hours and details.'],
    ['FurnishedFinder', 'Furnished Finder', 'furnishedfinder.com', 's', 'Mid-term stays for travelling nurses and professionals. Would bring in listings, tenant leads and messages.'],
    ['SiteMinder', 'SiteMinder', 'siteminder.com', 'k', 'A hotel channel manager and booking engine. Would bring in room types, rates, availability and reservations from every channel a hotel sells on; could send rate and availability updates.'],
  ],
  RevenueApps: [
    ['Wheelhouse', 'Wheelhouse', 'usewheelhouse.com', 'k', 'Dynamic pricing for short-term rentals. Would bring in each listing\'s base, minimum and maximum price and its recommendations; could send price settings once an administrator approves them.'],
    ['BeyondPricing', 'Beyond', 'beyondpricing.com', 'k', 'Dynamic pricing and market insight for rentals. Would bring in each listing\'s price settings and health scores; could send base and minimum prices once approved.'],
    ['AirDNA', 'AirDNA', 'airdna.co', 'k', 'Short-term rental market data. Useful for knowing how a market and its competitors perform. Would bring in occupancy, daily rate and revenue figures for the markets and comparable listings an account follows.'],
    ['KeyData', 'Key Data', 'keydatadashboard.com', 'k', 'Benchmarking for vacation rental managers. Would bring in a portfolio\'s occupancy, rate and revenue beside its market\'s.'],
    ['RoomPriceGenie', 'RoomPriceGenie', 'roompricegenie.com', 'k', 'Automated pricing for independent hotels. Would bring in recommended and published room prices by date; could send price settings once approved.'],
    ['Duetto', 'Duetto', 'duettocloud.com', 'k', 'Revenue management for hotels and resorts. Would bring in forecasts, rate recommendations and pickup by segment.'],
  ],
  OperationsApps: [
    ['Breezeway', 'Breezeway', 'breezeway.io', 'k', 'Property care and operations. Useful for knowing whether a home is clean and ready. Would bring in properties, cleaning and inspection tasks, checklists with photos, and maintenance work orders; could send new tasks and status changes.'],
    ['Turno', 'Turno', 'turno.com', 'k', 'Cleaner scheduling and a marketplace of cleaners. Would bring in cleaning projects, the cleaner on each, checklists, photos and problems reported; could send new cleans when a booking changes.'],
    ['OpertoTeams', 'Operto Teams', 'operto.com', 'k', 'Staff scheduling and task management for rentals. Would bring in staff, tasks, time worked and piece pay; could send tasks from bookings.'],
    ['Properly', 'Properly', 'getproperly.com', 'k', 'Visual cleaning checklists with photo proof. Would bring in jobs, checklists, photos and problems; could send jobs for new bookings.'],
    ['ResortCleaning', 'ResortCleaning', 'resortcleaning.com', 'k', 'Housekeeping and inspection scheduling for vacation rentals. Would bring in cleans, inspections, staff and work orders.'],
    ['hotelkit', 'hotelkit', 'hotelkit.net', 'k', 'Hotel housekeeping, repairs and team handovers. Would bring in room status, tasks, repairs and handover notes; could send tasks.'],
    ['Flexkeeping', 'Flexkeeping', 'flexkeeping.com', 'k', 'Hotel housekeeping and maintenance. Would bring in room cleaning status, tasks and maintenance issues; could send tasks.'],
    ['Snapfix', 'Snapfix', 'snapfix.com', 'k', 'Maintenance and compliance by photo. Would bring in issues with their photos, status and who has them; could send new issues.'],
  ],
  AccessApps: [
    ['Seam', 'Seam', 'seam.co', 'k', 'One API for many brands of smart lock and thermostat. Useful for giving every booking its own door code. Would bring in devices, access codes and lock events; could send codes to create or end, and lock or unlock commands.'],
    ['RemoteLock', 'RemoteLock', 'remotelock.com', 's', 'Access control across many lock brands. Would bring in doors, guest access codes and entry events; could send codes for new bookings.'],
    ['Operto', 'Operto', 'operto.com', 'k', 'Keyless entry and guest check-in for rentals and hotels. Would bring in devices, access codes, check-in status and entry events; could send codes.'],
    ['PointCentral', 'PointCentral', 'pointcentral.com', 'k', 'Smart home control for rental managers. Would bring in locks, thermostats, codes and events; could send codes and temperature settings.'],
    ['Schlage', 'Schlage', 'schlage.com', 's', 'Smart locks. Would bring in locks, access codes and events; could send codes for bookings.'],
    ['Yale', 'Yale', 'yalehome.com', 's', 'Smart locks. Would bring in locks, access codes and events; could send codes for bookings.'],
    ['AugustHome', 'August', 'august.com', 's', 'Smart locks. Would bring in locks, guest access and entry events; could send access for bookings.'],
    ['igloohome', 'igloohome', 'igloohome.co', 'k', 'Smart locks and key boxes whose codes work offline. Would bring in devices and codes; could send a PIN for each booking.'],
    ['KeyNest', 'KeyNest', 'keynest.com', 'k', 'Key exchange through local shops and lockers. Would bring in keys, their locations and every collection and drop-off; could send collection codes for guests and cleaners.'],
  ],
  SmartHomeApps: [
    ['Minut', 'Minut', 'minut.com', 's', 'Noise, occupancy and temperature monitoring that keeps no recording. Useful for acting on a party before a neighbour complains. Would bring in sensors, noise and occupancy alerts, temperature and humidity.'],
    ['NoiseAware', 'NoiseAware', 'noiseaware.com', 'k', 'Noise monitoring for rentals. Would bring in sensors and noise alerts with how long and how loud.'],
    ['ecobee', 'ecobee', 'ecobee.com', 's', 'Smart thermostats. Would bring in thermostats, temperature, mode and schedules; could send settings between stays.'],
    ['StayFi', 'StayFi', 'stayfi.com', 'k', 'Guest Wi-Fi that collects a contact at sign-in. Would bring in guests who joined the Wi-Fi with their email and stay; could send them to a marketing list.'],
  ],
  ScreeningApps: [
    ['Autohost', 'Autohost', 'autohost.ai', 'k', 'Guest screening and identity verification. Useful for deciding on a risky booking. Would bring in each reservation\'s verification status and risk rating.'],
    ['Truvi', 'Truvi', 'truvi.com', 'k', 'Guest screening and damage protection, formerly Superhog. Would bring in verification results, protection cover and claims.'],
    ['Safely', 'Safely', 'safely.com', 'k', 'Guest screening and short-term rental insurance. Would bring in screened guests, policies and claims with their status.'],
    ['Chekin', 'Chekin', 'chekin.com', 'k', 'Online check-in, identity checks and guest registration with authorities. Would bring in check-in status, guest details given and documents completed.'],
    ['Waivo', 'Waivo', 'waivo.com', 'k', 'Damage waivers for rentals. Would bring in the bookings covered and claims with their status and payout.'],
  ],
  GuestExperienceApps: [
    ['Duve', 'Duve', 'duve.com', 'k', 'A guest app for check-in, messages and upsells. Would bring in guests\' check-in details, upsell orders and guest messages; could send messages and offers.'],
    ['EnsoConnect', 'Enso Connect', 'ensoconnect.com', 'k', 'A guest portal with verification, upsells and smart home control. Would bring in guest journeys, upsell purchases and messages; could send messages.'],
    ['TouchStay', 'Touch Stay', 'touchstay.com', 'k', 'Digital guidebooks. Would bring in each property\'s guidebook as posts an AI app can answer guests from, and which guests opened it.'],
    ['Canary', 'Canary', 'canarytechnologies.com', 'k', 'Hotel check-in, messaging, upsells and payment forms. Would bring in check-in status, guest messages and upsell orders; could send messages.'],
    ['Akia', 'Akia', 'akia.com', 'k', 'Guest texting, forms and digital check-in. Would bring in guest threads, forms completed and requests; could send texts.'],
    ['Oaky', 'Oaky', 'oaky.com', 'k', 'Upsells for hotels. Would bring in offers, what each guest bought and the revenue.'],
    ['MountApp', 'Mount', 'rentmount.com', 'k', 'Rentals of amenities and add-ons at a property. Would bring in what guests rented and the revenue.'],
  ],
  ReviewApps: [
    ['TrustYou', 'TrustYou', 'trustyou.com', 'k', 'Guest reviews gathered from every site, with surveys. Would bring in reviews, scores and survey answers; could send review responses.'],
    ['Revinate', 'Revinate', 'revinate.com', 'k', 'Hotel guest CRM, email marketing and reputation. Would bring in guest profiles, reviews and campaign results.'],
  ],
  MessagingApps: [
    ['Slack', 'Slack', 'slack.com', 's', 'Team chat. Useful for bringing the team\'s own conversations beside the guests\'. Would bring in channels, members and messages as threads; could send messages and alerts to a channel.'],
    ['MicrosoftTeams', 'Microsoft Teams', 'teams.microsoft.com', 's', 'Team chat and meetings in Microsoft 365. Would bring in teams, channels and messages as threads; could send messages to a channel.'],
    ['Quo', 'Quo', 'quo.com', 'k', 'A business phone, formerly OpenPhone. Would bring in numbers, contacts, calls, voicemails and texts as threads; could send texts.'],
    ['RingCentral', 'RingCentral', 'ringcentral.com', 's', 'A business phone system. Would bring in extensions, calls, voicemails and texts as threads; could send texts.'],
    ['Messenger', 'Messenger', 'messenger.com', 's', 'Messages to a Facebook page. Would bring in conversations with the people who wrote to the page; could send replies.'],
    ['Instagram', 'Instagram', 'instagram.com', 's', 'Direct messages and comments of a business account. Would bring in message threads and comments; could send replies.'],
  ],
  SupportApps: [
    ['Intercom', 'Intercom', 'intercom.com', 'k', 'Website chat and a help desk. Would bring in contacts, conversations and help articles; could send replies and notes.'],
    ['Zendesk', 'Zendesk', 'zendesk.com', 'k', 'A support help desk. Would bring in tickets, customers and help articles; could send replies and status changes.'],
    ['FrontApp', 'Front', 'front.com', 'k', 'Shared inboxes for a team. Would bring in conversations, contacts and comments; could send replies.'],
    ['Zoom', 'Zoom', 'zoom.us', 's', 'Video meetings. Would bring in meetings, recordings, transcripts and summaries as posts.'],
    ['Granola', 'Granola', 'granola.ai', 's', 'AI meeting notes. Would bring in each meeting\'s notes and transcript as posts.'],
    ['Fireflies', 'Fireflies', 'fireflies.ai', 'k', 'Meeting transcription. Would bring in transcripts, summaries and action items as posts and tasks.'],
    ['Fathom', 'Fathom', 'fathom.video', 'k', 'Meeting recording and summaries. Would bring in recordings, transcripts, summaries and action items.'],
    ['Plaud', 'Plaud', 'plaud.ai', 's', 'A voice recorder with AI notes. Would bring in recordings\' transcripts and summaries as posts.'],
    ['WisprFlow', 'Wispr Flow', 'wisprflow.ai', 's', 'Voice dictation. Would bring in dictated notes as posts.'],
    ['Calendly', 'Calendly', 'calendly.com', 'k', 'Scheduling links. Would bring in event types and booked meetings with who booked them; could send scheduling links.'],
    ['SuperhumanMail', 'Superhuman Mail', 'superhuman.com', 's', 'An email client. Would bring in mail threads as Messages reads them; could send drafts and replies.'],
  ],
  FinanceApps: [
    ['Stripe', 'Stripe', 'stripe.com', 'k', 'Online payments. Useful for seeing what each guest paid and what is disputed. Would bring in customers, payments, refunds, payouts and disputes; could send payment links and refunds once an administrator approves them.'],
    ['PayPal', 'PayPal', 'paypal.com', 'k', 'Payments and invoices. Would bring in transactions, invoices and disputes; could send invoices.'],
    ['SquareUp', 'Square', 'squareup.com', 'k', 'Payments and point of sale. Would bring in payments, orders, customers and items sold.'],
    ['Clearing', 'Clearing', 'getclearing.co', 'k', 'Trust accounting and owner statements for rental managers. Would bring in owner statements, journal entries and balances by listing.'],
    ['Topkey', 'Topkey', 'topkey.io', 'k', 'Expense cards and bookkeeping for property managers. Would bring in card transactions with the listing and owner each belongs to.'],
    ['Ramp', 'Ramp', 'ramp.com', 's', 'Company cards, bills and expenses. Would bring in transactions, bills, vendors and receipts.'],
    ['NetSuite', 'NetSuite', 'netsuite.com', 'k', 'Enterprise accounting and ERP. Would bring in customers, vendors, invoices, bills and the ledger; could send invoices and journal entries once approved.'],
    ['Gusto', 'Gusto', 'gusto.com', 's', 'Payroll and benefits. Would bring in employees, pay runs and time off.'],
    ['AvalaraMyLodgeTax', 'Avalara MyLodgeTax', 'avalara.com', 'k', 'Lodging tax registration and filing. Would bring in the tax returns filed for each property and what is due.'],
    ['InteractiveBrokers', 'Interactive Brokers', 'interactivebrokers.com', 's', 'A brokerage. Would bring in positions, balances and activity, read only. Mench places no trades.'],
    ['Toast', 'Toast', 'toasttab.com', 'k', 'A restaurant point of sale. Would bring in orders, menu items, sales and staff shifts for a hotel\'s restaurant or bar.'],
  ],
  CRMApps: [
    ['HubSpot', 'HubSpot', 'hubspot.com', 'k', 'CRM, marketing and sales. Would bring in contacts, companies, deals and tickets; could send new contacts, notes and deal updates.'],
    ['Salesforce', 'Salesforce', 'salesforce.com', 's', 'Enterprise CRM. Would bring in accounts, contacts, leads, opportunities and cases; could send records and updates.'],
    ['Mailchimp', 'Mailchimp', 'mailchimp.com', 'k', 'Email marketing. Would bring in audiences, subscribers and campaign results; could send past guests to an audience.'],
    ['Klaviyo', 'Klaviyo', 'klaviyo.com', 'k', 'Email and text marketing. Would bring in profiles, lists and campaign results; could send guests and their stays as events.'],
    ['SendSquared', 'SendSquared', 'sendsquared.com', 'k', 'CRM and marketing built for vacation rentals. Would bring in leads, guests and campaign results; could send contacts.'],
    ['GoogleAnalytics', 'Google Analytics', 'analytics.google.com', 's', 'Website traffic. Would bring in visits, sources and conversions of a direct booking site.'],
    ['Apolloio', 'Apollo.io', 'apollo.io', 'k', 'Sales prospecting. Would bring in contacts, companies and outreach sequences.'],
    ['ZoomInfo', 'ZoomInfo', 'zoominfo.com', 's', 'Business contact data. Would bring in company and contact records an account has saved.'],
    ['ClayApp', 'Clay', 'clay.com', 'k', 'Lead lists enriched from many sources. Would bring in tables of leads and what was found about each.'],
    ['Semrush', 'Semrush', 'semrush.com', 'k', 'Search and competitor research. Would bring in keyword rankings, traffic estimates and site audits.'],
    ['Ahrefs', 'Ahrefs', 'ahrefs.com', 'k', 'Search research and backlinks. Would bring in rankings, backlinks and site health.'],
    ['vidIQ', 'vidIQ', 'vidiq.com', 's', 'YouTube growth tools. Would bring in a channel\'s videos, views and keyword ideas.'],
    ['Metricool', 'Metricool', 'metricool.com', 'k', 'Social media scheduling and analytics. Would bring in posts, reach and engagement by network; could send posts to schedule.'],
    ['TikTokForBusiness', 'TikTok for Business', 'tiktok.com', 's', 'TikTok advertising. Would bring in campaigns, spend and results.'],
    ['Windsorai', 'Windsor.ai', 'windsor.ai', 'k', 'Marketing data from many ad and analytics platforms in one feed. Would bring in spend, clicks and conversions by channel.'],
    ['WindsoraiSocial', 'Windsor.ai for Social Media', 'windsor.ai', 'k', 'Social media data from many networks in one feed. Would bring in posts, followers and engagement.'],
    ['Supermetrics', 'Supermetrics', 'supermetrics.com', 'k', 'Marketing analytics from many platforms. Would bring in campaign spend and results by source.'],
  ],
  FileApps: [
    ['GoogleDrive', 'Google Drive', 'drive.google.com', 's', 'Files and documents. Useful for letting an AI app answer from a team\'s own documents. Would bring in folders and files as posts; could send new files.'],
    ['GoogleCalendar', 'Google Calendar', 'calendar.google.com', 's', 'Calendars. Would bring in events with their guests and times; could send events for check-ins, cleans and tasks.'],
    ['Dropbox', 'Dropbox', 'dropbox.com', 's', 'Files and photos. Would bring in folders and files as posts; could send new files.'],
    ['BoxFiles', 'Box', 'box.com', 's', 'Enterprise file storage. Would bring in folders and files as posts; could send new files.'],
    ['Notion', 'Notion', 'notion.so', 'k', 'Docs and team wikis. Useful for standard operating procedures an AI app can follow. Would bring in pages and databases as posts; could send new pages.'],
    ['Airtable', 'Airtable', 'airtable.com', 'k', 'Team databases. Would bring in bases, tables and records as users and posts; could send new records and changes.'],
    ['Smartsheet', 'Smartsheet', 'smartsheet.com', 'k', 'Sheets for projects and operations. Would bring in sheets and rows; could send rows and changes.'],
    ['Docusign', 'Docusign', 'docusign.com', 's', 'Electronic signatures. Would bring in envelopes, who signed and when; could send an agreement for signature.'],
    ['Jotform', 'Jotform', 'jotform.com', 'k', 'Online forms. Would bring in forms and every submission as a post.'],
    ['MicrosoftLearn', 'Microsoft Learn', 'learn.microsoft.com', 's', 'Microsoft\'s documentation. Would let an AI app search and read it. Nothing of an account is read.'],
  ],
  ProjectApps: [
    ['Atlassian', 'Atlassian', 'atlassian.com', 'k', 'Jira and Confluence. Would bring in projects, issues and pages; could send issues, comments and status changes.'],
    ['Asana', 'Asana', 'asana.com', 'k', 'Projects and tasks. Would bring in workspaces, projects and tasks as Mench workspaces and tasks; could send tasks and updates.'],
    ['Linear', 'Linear', 'linear.app', 'k', 'Issue tracking for product teams. Would bring in teams, projects and issues as tasks; could send issues and updates.'],
    ['mondaycom', 'monday.com', 'monday.com', 'k', 'Boards and tasks. Would bring in boards, items and people as workspaces and tasks; could send items and status changes.'],
    ['ClickUp', 'ClickUp', 'clickup.com', 'k', 'Tasks and docs. Would bring in spaces, lists and tasks as workspaces and tasks; could send tasks and updates.'],
    ['Trello', 'Trello', 'trello.com', 'k', 'Boards of cards. Would bring in boards, lists and cards as workspaces and tasks; could send cards.'],
    ['Todoist', 'Todoist', 'todoist.com', 'k', 'A personal to-do list. Would bring in projects and tasks; could send tasks.'],
  ],
  AutomationApps: [
    ['Zapier', 'Zapier', 'zapier.com', 's', 'Automation between thousands of apps. Useful as a bridge to an app Mench does not connect yet. Would let a Zap write posts and users on Mench, and let Mench start a Zap.'],
    ['MakeAutomation', 'Make', 'make.com', 'k', 'Visual automation between apps. Would let a scenario write posts and users on Mench, and let Mench start a scenario.'],
    ['n8n', 'n8n', 'n8n.io', 'k', 'Workflow automation an operator can host. Would let a workflow write posts and users on Mench, and let Mench start a workflow.'],
  ],
  DesignApps: [
    ['Canva', 'Canva', 'canva.com', 's', 'Graphic design. Would bring in designs and brand assets; could send text and pictures to make a design from.'],
    ['Figma', 'Figma', 'figma.com', 'k', 'Interface design. Would bring in files, frames and comments.'],
    ['Adobe', 'Adobe', 'adobe.com', 's', 'Adobe\'s creative apps. Would bring in files and assets from an account\'s libraries.'],
    ['Miro', 'Miro', 'miro.com', 's', 'Online whiteboards. Would bring in boards and what is on them.'],
    ['Lucid', 'Lucid', 'lucid.co', 's', 'Diagrams and whiteboards. Would bring in documents and diagrams.'],
    ['Gamma', 'Gamma', 'gamma.app', 'k', 'AI presentations and pages. Would bring in decks; could send an outline to make one from.'],
    ['Excalidraw', 'Excalidraw', 'excalidraw.com', 's', 'Hand-drawn style diagrams. Would let an AI app draw a diagram from a post.'],
    ['Mobbin', 'Mobbin', 'mobbin.com', 's', 'A library of real app designs. Would let an AI app search it for reference.'],
    ['TrimbleSketchUp', 'Trimble SketchUp', 'sketchup.com', 's', '3D modelling. Would bring in models and their scenes.'],
    ['Descript', 'Descript', 'descript.com', 's', 'Video and podcast editing by text. Would bring in projects and transcripts.'],
    ['OpusClip', 'OpusClip', 'opus.pro', 'k', 'Short clips cut from long video. Would bring in clips; could send a video to cut.'],
    ['ElevenLabs', 'ElevenLabs', 'elevenlabs.io', 'k', 'AI voices. Would let a post be read aloud in a chosen voice, on the member\'s own key.'],
    ['HeyGen', 'HyperFrames by HeyGen', 'heygen.com', 'k', 'AI video. Would let a post be made into a video, on the member\'s own key.'],
  ],
  DevOpsApps: [
    ['Supabase', 'Supabase', 'supabase.com', 'k', 'A hosted Postgres database with sign-in and storage. Would bring in projects and tables; an AI app could read them and propose changes that wait for approval.'],
    ['Vercel', 'Vercel', 'vercel.com', 'k', 'Website hosting and deploys. Would bring in projects and deployments; an AI app could read their state and propose a redeploy or rollback.'],
    ['Cloudflare', 'Cloudflare Developer Platform', 'cloudflare.com', 'k', 'Workers, storage and DNS. Would bring in zones, workers and their settings; changes would wait for approval.'],
    ['Netlify', 'Netlify', 'netlify.com', 'k', 'Website hosting and deploys. Would bring in sites and deploys; could propose a redeploy or rollback.'],
    ['Sentry', 'Sentry', 'sentry.io', 'k', 'Error tracking. Would bring in projects and issues with their stack traces as posts and tasks.'],
    ['Datadog', 'Datadog', 'datadoghq.com', 'k', 'Monitoring. Would bring in monitors, alerts and dashboards.'],
    ['Postman', 'Postman', 'postman.com', 'k', 'API collections and tests. Would bring in workspaces, collections and test runs.'],
    ['PostHog', 'PostHog', 'posthog.com', 'k', 'Product analytics. Would bring in events, insights and feature flags.'],
  ],
  CodingApps: [
    ['HuggingFace', 'Hugging Face', 'huggingface.co', 'k', 'Models and datasets. Would bring in an account\'s models, datasets and Spaces.'],
    ['Context7', 'Context7', 'context7.com', 'k', 'Current documentation for code libraries. Would let an AI app read a library\'s docs as it writes.'],
    ['Lovable', 'Lovable', 'lovable.dev', 's', 'Apps built by prompt. Would bring in projects; could send a prompt to change one.'],
  ],
  DataApps: [
    ['GoogleBigQuery', 'Google Cloud BigQuery', 'cloud.google.com', 's', 'A data warehouse. Would bring in datasets and tables; an AI app could run read-only queries.'],
    ['Snowflake', 'Snowflake', 'snowflake.com', 'k', 'A data warehouse. Would bring in databases and tables; an AI app could run read-only queries.'],
    ['Amplitude', 'Amplitude', 'amplitude.com', 'k', 'Product analytics. Would bring in charts, cohorts and event counts.'],
  ],
  ResearchApps: [
    ['Firecrawl', 'Firecrawl', 'firecrawl.dev', 'k', 'Reads web pages as clean text. Would let an AI app read a page a post names, on the member\'s own key.'],
    ['Exa', 'Exa', 'exa.ai', 'k', 'Web search built for AI. Would let an AI app search the web from a post, on the member\'s own key.'],
    ['PerplexityComputer', 'Perplexity Computer', 'perplexity.ai', 'k', 'Researched answers with sources. Would let a post be researched and answered, on the member\'s own key.'],
    ['Consensus', 'Consensus', 'consensus.app', 's', 'Search across peer-reviewed research. Would let an AI app find and cite papers.'],
    ['PubMed', 'PubMed', 'pubmed.ncbi.nlm.nih.gov', 's', 'Biomedical literature. Would let an AI app search and cite it. Nothing of an account is read.'],
    ['bioRxiv', 'bioRxiv', 'biorxiv.org', 's', 'Biology preprints. Would let an AI app search and cite them. Nothing of an account is read.'],
    ['ChEMBL', 'ChEMBL', 'ebi.ac.uk', 's', 'Bioactive molecules and drug data. Would let an AI app look up compounds and targets. Nothing of an account is read.'],
    ['ClinicalTrials', 'Clinical Trials', 'clinicaltrials.gov', 's', 'The public registry of clinical studies. Would let an AI app search it. Nothing of an account is read.'],
    ['ClaudeAcademy', 'Claude Academy', 'anthropic.com', 's', 'Anthropic\'s courses. Would let an AI app search and read them.'],
    ['PitchBook', 'PitchBook Premium', 'pitchbook.com', 's', 'Private market data. Would bring in the companies, deals and investors an account follows.'],
    ['SPGlobal', 'S&P - Deterministic Retrieval', 'spglobal.com', 'k', 'S&P Global\'s financial data. Would let an AI app look up company and market figures an account is licensed for.'],
  ],
  StaffingApps: [
    ['Connecteam', 'Connecteam', 'connecteam.com', 'k', 'Shifts, time clock and staff chat for field teams. Would bring in staff, shifts, hours worked and forms; could send shifts and tasks.'],
    ['Deputy', 'Deputy', 'deputy.com', 'k', 'Rosters and timesheets. Would bring in staff, shifts and timesheets; could send shifts.'],
    ['Indeed', 'Indeed', 'indeed.com', 's', 'Job listings. Would bring in an employer\'s jobs and applicants.'],
  ],
  WebsiteApps: [
    ['WordPress', 'WordPress', 'wordpress.com', 'k', 'Websites. Would bring in pages and posts of a direct booking site; could send new posts and page changes.'],
    ['Webflow', 'Webflow', 'webflow.com', 'k', 'Designed websites. Would bring in sites, pages and collection items; could send items.'],
    ['Wix', 'Wix', 'wix.com', 'k', 'Websites. Would bring in sites, pages, contacts and bookings made on them.'],
    ['Shopify', 'Shopify', 'shopify.com', 'k', 'An online store. Useful for a guest shop or amenity sales beside bookings. Would bring in products, orders and customers.'],
  ],
  LifestyleApps: [
    ['Kiwicom', 'Kiwi.com', 'kiwi.com', 's', 'Flight search. Would let an AI app search flights for a trip.'],
    ['Spotify', 'Spotify', 'spotify.com', 's', 'Music. Would bring in a person\'s playlists; could start a playlist on a property\'s speaker account.'],
    ['Strava', 'Strava', 'strava.com', 's', 'Fitness tracking. Would bring in a person\'s activities.'],
  ],
};

// What each is useful for, said in every description (Shervin, 11 December, 6:04 pm: "a very clear description of how
// that connection could be useful and what data could be transferred and exchanged, so they know in advance what to
// expect"). A description is: what the app is. What connecting it is useful for. What would be brought in; what could be
// sent. One that names nothing to send says so.
const USEFUL = {
  Bookingcom: 'answering its guests and reviews from one inbox, and seeing every booking beside the rest', Vrbo: 'keeping its bookings and guest messages beside those of every other channel',
  Expedia: 'seeing the bookings made there with every other channel\'s', Agoda: 'operators with guests from Asia, whose bookings would sit with the rest',
  GoogleBusinessProfile: 'answering Google reviews in time and keeping hours and details right', FurnishedFinder: 'following mid-term leads beside short-term bookings, so no lead waits',
  SiteMinder: 'hotels that sell on many channels and want one record of every booking',
  Wheelhouse: 'seeing why a night is priced as it is, and having an AI app propose changes', BeyondPricing: 'comparing a listing\'s price with its market and catching one priced too low',
  KeyData: 'showing owners how their homes perform against the market', RoomPriceGenie: 'small hotels that want each day\'s price explained and checked', Duetto: 'revenue teams that want forecasts beside the bookings they come from',
  Turno: 'knowing each clean is assigned and done before the next guest arrives', OpertoTeams: 'one view of who does what today, and paying staff by the work done', Properly: 'checking a clean by its photos without visiting the home',
  ResortCleaning: 'larger managers who schedule cleans and inspections by the day', hotelkit: 'a hotel team\'s daily handovers and repairs in one record', Flexkeeping: 'knowing which rooms are clean and what is broken, as it happens',
  Snapfix: 'following a repair from the photo that reported it to the fix',
  RemoteLock: 'giving each guest a code that works only for their stay', Operto: 'check-in without keys, and knowing when the guest arrived', PointCentral: 'managers of many homes who set codes and temperature from one place',
  Schlage: 'homes with Schlage locks: a code for each stay, made and removed by itself', Yale: 'homes with Yale locks: a code for each stay, made and removed by itself', AugustHome: 'homes with August locks: access for each stay, and knowing who came in',
  igloohome: 'homes with weak Wi-Fi, where a PIN has to work without the lock being online', KeyNest: 'homes with ordinary keys: knowing where each key is and who holds it',
  NoiseAware: 'acting on noise before a neighbour or the city complains', ecobee: 'saving energy between stays and a comfortable home at check-in', StayFi: 'learning who actually stayed, not only who booked, for direct marketing',
  Truvi: 'knowing a guest is verified and a stay is covered before check-in', Safely: 'knowing which stays are insured and following a claim to its end', Chekin: 'check-in without a front desk, and guest registration where the law asks for it',
  Waivo: 'following a damage claim without leaving the reservation',
  Duve: 'seeing what each guest filled in and bought before they arrive', EnsoConnect: 'one view of where each guest is in their stay, from booking to check-out', TouchStay: 'answering guests\' questions from the home\'s own guidebook',
  Canary: 'hotels that want check-in, guest texts and upsells in one record', Akia: 'answering guest texts from Messages with every other conversation', Oaky: 'seeing which offers guests buy, and making them at the right time',
  MountApp: 'earning from bikes, boats and gear, and knowing what is rented when',
  TrustYou: 'every review from every site in one place, answered in time', Revinate: 'hotels that want guest history, reviews and campaigns in one record',
  MicrosoftTeams: 'teams that work in Microsoft 365 and want alerts where they already talk', Quo: 'calls and texts with guests and vendors beside the rest of Messages', RingCentral: 'offices on RingCentral, whose calls and texts would sit in Messages',
  Messenger: 'answering people who write to the Facebook page from Messages', Instagram: 'answering direct messages and comments from Messages',
  Intercom: 'answering website visitors from Messages, with help articles an AI app can use', Zendesk: 'support teams that want tickets beside guest conversations', FrontApp: 'teams that already share an inbox there and want it on the ledger',
  Zoom: 'keeping what was said and decided in a meeting where the team works', Granola: 'turning meeting notes into posts and tasks', Fireflies: 'turning a meeting\'s action items into tasks with owners',
  Fathom: 'keeping a meeting\'s summary and next steps without writing them up', Plaud: 'turning a walk-through or a site visit recorded by voice into notes and tasks', WisprFlow: 'writing posts and tasks by voice',
  Calendly: 'owner calls and viewings booked without back and forth', SuperhumanMail: 'people who live in Superhuman and want its mail in Messages',
  PayPal: 'matching payments and refunds to the stays they belong to', SquareUp: 'sales taken on site, such as a shop, a bar or extras, beside bookings', Clearing: 'owner statements made from the same bookings and expenses the ledger holds',
  Topkey: 'knowing which home and owner each expense belongs to', Ramp: 'every company expense with its receipt, ready to be put against a home', NetSuite: 'larger companies whose books are kept in NetSuite',
  Gusto: 'seeing payroll beside hours worked and jobs done', AvalaraMyLodgeTax: 'knowing each home\'s lodging tax is filed, and what is due', InteractiveBrokers: 'an owner who wants holdings beside the rest of their finances',
  Toast: 'a hotel\'s restaurant or bar sales beside its room revenue',
  HubSpot: 'following owner leads and partners from first contact to signed contract', Salesforce: 'companies whose sales and service are run in Salesforce', Mailchimp: 'emailing past guests to bring them back direct',
  Klaviyo: 'emails and texts timed to a guest\'s stay', SendSquared: 'rental managers who market to past guests and new leads', GoogleAnalytics: 'knowing where direct bookings come from',
  Apolloio: 'finding property owners and partners to reach out to', ZoomInfo: 'sales teams that need the right person at a company', ClayApp: 'building a researched list of owners or partners to contact',
  Semrush: 'knowing which searches bring guests to a direct booking site', Ahrefs: 'raising a direct booking site\'s place in search', vidIQ: 'growing a property\'s or a brand\'s channel on YouTube',
  Metricool: 'planning a property\'s social posts and seeing what works', TikTokForBusiness: 'knowing what paid TikTok brings in', Windsorai: 'one view of what every ad channel costs and returns',
  WindsoraiSocial: 'one view of how every social account grows', Supermetrics: 'marketing reports without copying numbers by hand',
  GoogleCalendar: 'the team\'s day (check-ins, cleans, tasks) on the calendar they already use', Dropbox: 'property photos, contracts and manuals within an AI app\'s reach', BoxFiles: 'companies that keep contracts and documents in Box',
  Airtable: 'operators who run on Airtable bases and want them on the ledger', Smartsheet: 'teams that plan projects and turnovers in sheets', Docusign: 'knowing which owner and rental agreements are signed and which wait',
  Jotform: 'guest, owner and staff forms that arrive as posts and start work', MicrosoftLearn: 'answering questions about Microsoft products from their own documentation',
  Atlassian: 'product and operations teams that track work in Jira', Asana: 'teams whose tasks are in Asana and should sit beside Mench\'s', Linear: 'product teams that want issues beside the conversations behind them',
  mondaycom: 'teams moving their boards to Mench, or keeping both in step', ClickUp: 'teams whose tasks and docs are in ClickUp', Trello: 'small teams that plan on boards', Todoist: 'a person\'s own to-dos beside their team\'s tasks',
  MakeAutomation: 'a bridge to an app Mench does not connect yet, built without code', n8n: 'a bridge to other apps that an operator hosts and controls',
  Canva: 'listing graphics, guidebooks and social posts made from what the ledger knows', Figma: 'design teams that want their files and comments where the work is discussed', Adobe: 'teams whose photos and brand assets are in Adobe\'s libraries',
  Miro: 'keeping a workshop\'s or a plan\'s board with the project it belongs to', Lucid: 'process and floor plan diagrams kept with the work they describe', Gamma: 'an owner report or a pitch deck made from a post',
  Excalidraw: 'explaining a process or a layout with a quick sketch', Mobbin: 'design reference when an app or a page is built', TrimbleSketchUp: 'renovation and furnishing plans kept with the property',
  Descript: 'property videos and podcasts edited from their transcript', OpusClip: 'short social clips from a property tour', ElevenLabs: 'spoken guides and welcome messages in one consistent voice', HeyGen: 'welcome and how-to videos without filming',
  Supabase: 'builders whose app data is there and who want an AI app to work with it', Vercel: 'sites hosted on Vercel: knowing every deploy and undoing a bad one quickly', Cloudflare: 'seeing a domain\'s and a site\'s settings in one place',
  Netlify: 'sites hosted on Netlify: knowing every deploy and undoing a bad one quickly', Sentry: 'turning an error into a task that says what caused it', Datadog: 'knowing a service is unhealthy without watching a dashboard',
  Postman: 'keeping an API\'s tests and their results with the project', PostHog: 'knowing how people use a product, and which features are switched on',
  HuggingFace: 'builders who host models and datasets there', Context7: 'code written against the current version of a library, not an old one', Lovable: 'changing a prompted app from the conversation about it',
  GoogleBigQuery: 'asking questions of company data in plain words', Snowflake: 'companies whose data is in Snowflake: questions asked of it in plain words', Amplitude: 'product teams that want usage numbers beside their plans',
  Firecrawl: 'bringing a competitor\'s listing or a regulation\'s page into a conversation', Exa: 'answers from the web as it is today, not from a model\'s memory', PerplexityComputer: 'a researched answer with its sources, written into the thread',
  Consensus: 'answers backed by published research', PubMed: 'health and science questions answered from the literature', bioRxiv: 'the newest biology research before it is published', ChEMBL: 'drug discovery and chemistry questions',
  ClinicalTrials: 'finding studies by condition, treatment or place', ClaudeAcademy: 'learning to work with Claude from Anthropic\'s own material', PitchBook: 'investors and founders who follow companies and deals',
  SPGlobal: 'financial analysis on licensed market data',
  Connecteam: 'cleaners and field staff who clock in on a phone', Deputy: 'knowing who is on shift and what the hours cost', Indeed: 'hiring cleaners and staff, with applicants as people on the ledger',
  WordPress: 'keeping a direct booking site\'s pages current from the ledger', Webflow: 'a designed site whose listings and articles are kept current', Wix: 'small operators whose site and its enquiries are on Wix',
  Kiwicom: 'planning travel to a property or an event', Spotify: 'a home\'s welcome playlist, or a person\'s own music', Strava: 'a person\'s own activity beside the rest of their day',
};
const SENDS = /could |Would let|wait for approval|places no trades|Nothing of an account|read only/i;
for (const apps of Object.values(APPS)) for (const app of apps) {
  let bio = app[4];
  if (USEFUL[app[0]] && !/Useful (for|as) /.test(bio)) bio = bio.replace(/^(.*?\.)\s+/, (m, first) => first + ' Useful for ' + USEFUL[app[0]] + '. ');
  if (/Would bring in/.test(bio) && !SENDS.test(bio)) bio += ' Read only: nothing would be sent to it.';
  app[4] = bio;
}

// The second part (apps/3900164.catalog2.js; Shervin, 12 December, 3:53 pm: "The 300 extra connectors: go ahead and add them all"):
// 300 more, each after the apps its group had, its line already whole. One with nothing to send says it is read only.
const MORE = require('./3900164.catalog2');
for (const [list, apps] of Object.entries(MORE)) {
  for (const app of apps) if (/Would bring in/.test(app[4]) && !SENDS.test(app[4])) app[4] += ' Read only: nothing would be sent to it.';
  (APPS[list] = APPS[list] || []).push(...apps);
}

// The picture of each, from its maker's own address: the icon that site publishes for itself, at a size that stays
// sharp. Each address was loaded once in a browser on 11 December: 178 of 212 came back 48 pixels or wider. Where the
// plain address gave a small one and another address of the same maker gave a sharp one, that one is named here; where
// nothing of the maker's own came back, there is no picture and the app wears its group's icon.
const g = domain => 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(domain) + '&sz=128';
const PICTURES = {
  'roompricegenie.com': g('app.roompricegenie.com'), 'slack.com': g('api.slack.com'), 'ringcentral.com': g('app.ringcentral.com'), 'zoom.us': g('app.zoom.us'),
  'salesforce.com': g('login.salesforce.com'), 'dropbox.com': g('dropbox.design'), 'oracle.com': g('docs.oracle.com'), 'mail.yahoo.com': g('yahoo.com'),
  'whatsapp.com': g('business.whatsapp.com'), 'render.com': g('dashboard.render.com'), 'github.com': 'https://github.com/fluidicon.png',
  'analytics.google.com': 'https://www.gstatic.com/analytics-suite/header/suite/v2/ic_analytics.svg',
  'drive.google.com': 'https://www.gstatic.com/images/branding/product/2x/drive_2020q4_48dp.png',
  'calendar.google.com': 'https://www.gstatic.com/images/branding/product/2x/calendar_2020q4_48dp.png',
  'gmail.com': 'https://www.gstatic.com/images/branding/product/2x/gmail_2020q4_48dp.png',
  'gusto.com': 'https://gusto.com/apple-touch-icon.png', 'squareup.com': 'https://squareup.com/apple-touch-icon.png',
  // (where Google held only a small one, the same icon as DuckDuckGo keeps it)
  'noiseaware.com': 'https://icons.duckduckgo.com/ip3/noiseaware.com.ico', 'waivo.com': 'https://icons.duckduckgo.com/ip3/waivo.com.ico', 'kigo.net': 'https://icons.duckduckgo.com/ip3/kigo.net.ico',
  'ebi.ac.uk': 'https://icons.duckduckgo.com/ip3/ebi.ac.uk.ico',
  // (the second part, loaded in a browser on 12 December: 268 of its 295 addresses came back 48 pixels or wider as they are)
  'swagger.io': 'https://icons.duckduckgo.com/ip3/swagger.io.ico', 'turbotax.intuit.com': 'https://icons.duckduckgo.com/ip3/turbotax.intuit.com.ico', 'nest.google.com': 'https://icons.duckduckgo.com/ip3/nest.google.com.ico',
  'str.com': 'https://icons.duckduckgo.com/ip3/str.com.ico', 'taskbird.com': 'https://icons.duckduckgo.com/ip3/taskbird.com.ico',
  'bitly.com': g('app.bitly.com'), 'ruebarue.com': g('app.ruebarue.com'), 'codewords.agemo.ai': g('agemo.ai'), 'grafana.com': g('play.grafana.org'),
};
const NO_PICTURE = new Set(['august.com', 'schlage.com', 'biorxiv.org', 'wheniwork.com', 'bluetent.com', 'ezcare.io']);
const coverOf = domain => NO_PICTURE.has(domain) ? '' : PICTURES[domain] || g(domain);
// The apps Connectors listed before that wore an emoji or a plain icon: each gets its maker's picture too.
// [its handle, its maker's address]
const EARLIER = [
  ['Lodgix', 'lodgix.com'], ['CiiRUS', 'ciirus.com'], ['DirectSoftware', 'directsoftware.com'], ['Smily', 'smily.com'], ['SuperControl', 'supercontrol.co.uk'], ['Hostex', 'hostex.io'],
  ['Hosthub', 'hosthub.com'], ['Apaleo', 'apaleo.com'], ['RMSCloud', 'rmscloud.com'], ['LittleHotelier', 'littlehotelier.com'], ['Kigo', 'kigo.net'], ['GoogleWorkspace', 'google.com'], ['Gmail', 'gmail.com'], ['Microsoft365', 'microsoft365.com'],
  ['OutlookMail', 'outlook.com'], ['YahooMail', 'mail.yahoo.com'], ['iCloudMail', 'icloud.com'], ['ZohoMail', 'zoho.com'], ['Fastmail', 'fastmail.com'], ['PriceLabs', 'pricelabs.co'],
  ['Xero', 'xero.com'], ['Whatsapp', 'whatsapp.com'], ['Render', 'render.com'], ['Github', 'github.com'], ['AWS', 'aws.amazon.com'],
];
// The handles the ledger held before this catalogue, each the same app under its own name (looked up on 11 December):
// such a user is placed in its group as it is. Any other user found under a handle of the catalogue is somebody else,
// and that app is left out rather than given to them.
const REUSE = new Set(['airbnb', 'bookingcom', 'vrbo', 'expedia', 'tripadvisor', 'slack', 'messenger', 'instagram', 'intercom', 'calendly', 'stripe', 'paypal', 'hubspot', 'salesforce', 'mailchimp',
  'googleanalytics', 'googledrive', 'dropbox', 'jotform', 'atlassian', 'trello', 'figma', 'cloudflare', 'indeed', 'wordpress', 'shopify', 'spotify', 'strava',
  'bamboohr', 'surveymonkey']);      // (looked up on 12 December for the second part: both the app itself, made by Shervin, no words of their own)
// What a catalogue app asks: [field, how it is asked, where the answer is found], each one optional
const NOTE = ['ConnectorRequestScope', 'What do you need from it?', 'What it should bring in, or do, for you. An administrator reads this with your request.'];
// The apps Connectors listed before that could not be connected at all (the mailboxes but Google Workspace, QuickBooks
// and Xero): each can be asked for like the rest of the catalogue, with nothing but what the member needs from it.
const ALSO = ['Gmail', 'Microsoft365', 'OutlookMail', 'YahooMail', 'iCloudMail', 'ZohoMail', 'Fastmail', 'IMAPSMTP', 'Quickbooks', 'Xero'];
// (Shervin, 12 December, 4:28 pm: "for any single one of them, if a user requests it, they should be asked to give the
// initial information that is necessary for the connection to actually work." What a maker's API needs is only known for
// certain when its connector is built, so each is asked what such a connection usually takes, and any of it may be left
// empty: the key or token, the second half some makers give with it, and how the maker names the account; one signed in
// to at its maker says which account it is, and never a password. A fourth value is the field's place among the app's
// questions: the ones added on 12 December stand before what the member needs, which keeps the place it had.)
const asksOf = (name, auth) => auth === 'k' ? [
  ['PMSAPIKey', 'API key or access token', 'If ' + name + ' gives your account one. It is kept as a private value and is used once its connector is built.', 1],
  ['PMSAPISecret', 'API secret, if it comes with one', 'The second half some makers give with a key: a client secret or a token secret. Leave it empty if ' + name + ' gives a single value.', 1],
  ['PMSAccountID', 'Account ID or subdomain', 'How ' + name + ' names your account, if it does: a number, a subdomain or an address of its own. Leave it empty if it has none.', 1],
  [...NOTE, 2]] : [
  ['PMSUsername', 'The email your account signs in with', 'So an administrator knows which ' + name + ' account this is. Never your password: you sign in at ' + name + ' itself once its connector is built.', 0],
  [...NOTE, 1]];

module.exports = { LISTS, APPS, EARLIER, REUSE, ALSO, coverOf, asksOf };
