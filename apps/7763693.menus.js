'use strict';
// The menus of Domains: what a site can be for, how far a domain is, the records it needs and who keeps them, each a source on
// the ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('SiteKinds', 'What your site is for', 'far fa-shapes',
    'What a new site is for, which decides the left menu it starts with. The first line of each one\'s description says what that is.', [
    ['community', 'A community', 'Starts with a feed and a team everyone can join.', { cover: 'far fa-people-group' }],
    ['manager', 'Property management', 'Starts with listings, reservations, one calendar, reviews and your guest assistant, ready for your booking system.', { cover: 'far fa-house-chimney' }],
    ['personal', 'A person or a project', 'Starts with your notes and nothing else.', { cover: 'far fa-user' }]], { tips: true }),
  M('DomainStages', 'How far your domain is', 'far fa-signs-post',
    'The four things that happen between naming a site and seeing it live, in their order. The first line of each one\'s description says what is waited for.', [
    ['records', 'Your DNS records', 'You add the records below where you bought the domain. We look for them every minute.'],
    ['host', 'Our host', 'We add the domain to our host. Nothing for you to do.'],
    ['certificate', 'Its certificate', 'A certificate is made, so that the site opens with a lock. It takes a few minutes.'],
    ['live', 'Live', 'It answers. You are told by email too.']], { kind: 'steps', names: true, tips: true }),
  M('DomainRecordParts', 'The parts of a DNS record', 'far fa-table-columns',
    'The columns of the records a domain needs, named as most providers name them.', [
    ['type', 'Type'], ['name', 'Name'], ['value', 'Value'], ['now', 'Now']], { kind: 'columns', names: true }),
  M('DomainProviders', 'Who keeps the DNS', 'far fa-server',
    'The companies that keep the DNS of most domains. The first line of each one\'s description is where its records are changed.', [
    ['cloudflare', 'Cloudflare', 'https://dash.cloudflare.com'], ['godaddy', 'GoDaddy', 'https://dcc.godaddy.com/control/portfolio'], ['namecheap', 'Namecheap', 'https://ap.www.namecheap.com/domains/list'],
    ['route53', 'Amazon Route 53', 'https://console.aws.amazon.com/route53/v2/hostedzones'], ['squarespace', 'Squarespace', 'https://account.squarespace.com/domains'], ['porkbun', 'Porkbun', 'https://porkbun.com/account/domainsSpeedy'],
    ['wix', 'Wix', 'https://manage.wix.com/account/domains'], ['hostinger', 'Hostinger', 'https://hpanel.hostinger.com/domains'], ['ionos', 'IONOS', 'https://my.ionos.com/domains'], ['digitalocean', 'DigitalOcean', 'https://cloud.digitalocean.com/networking/domains']], { kind: 'names', names: true, tips: true }),
];
