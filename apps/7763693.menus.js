'use strict';
// The menus of Domains (@Domains), by the handles they and their entries were born with (menus.js says how to read this): what a site can be
// for, how far a domain is, the records it needs and who keeps them. What Mench is, in full: https://mench.com/about
module.exports = {
  // (its page lists every kind the ledger places there, apps/7763693.js: these three are the ones it has first words of its own for)
  SiteKinds: { _: 'tips', community: 'SiteKindsACommunity', manager: 'SiteKindsPropertyManagement', personal: 'SiteKindsAPersonOrAProject' },
  DomainStages: { _: 'names tips', records: 'DomainStagesYourDNSRecords', host: 'DomainStagesOurHost', certificate: 'DomainStagesItsCertificate', live: 'DomainStagesLive' },
  DomainRecordParts: { _: 'names', type: 'DomainRecordPartsType', name: 'DomainRecordPartsName', value: 'DomainRecordPartsValue', now: 'DomainRecordPartsNow' },
  DomainProviders: { _: 'names tips', cloudflare: 'DomainProvidersCloudflare', godaddy: 'DomainProvidersGoDaddy', namecheap: 'DomainProvidersNamecheap',
    route53: 'DomainProvidersAmazonRoute53', squarespace: 'DomainProvidersSquarespace', porkbun: 'DomainProvidersPorkbun', wix: 'DomainProvidersWix',
    hostinger: 'DomainProvidersHostinger', ionos: 'DomainProvidersIONOS', digitalocean: 'DomainProvidersDigitalOcean' }
};
