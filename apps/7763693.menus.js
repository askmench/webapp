'use strict';
// The menus of Domains (@Domains), by the handles they and their entries were born with (apps/7748583.js says how to read this): what a site can be
// for, how far a domain is, the records it needs and who keeps them. What Mench is, in full: https://mench.com/about
module.exports = {
  // (its page lists every kind Mench places there, apps/7763693.js: these three are the ones it has first words of its own for)
  SiteKinds: { _: 'server', community: 'SiteKindsACommunity', manager: 'SiteKindsPropertyManagement', personal: 'SiteKindsAPersonOrAProject' },
  DomainStages: { _: 'names tips', records: 'DomainStagesYourDNSRecords', host: 'DomainStagesOurHost', certificate: 'DomainStagesItsCertificate', live: 'DomainStagesLive' },
  DomainRecordParts: { _: 'names', type: 'DomainRecordPartsType', name: 'DomainRecordPartsName', value: 'DomainRecordPartsValue', now: 'DomainRecordPartsNow' },
  DomainProviders: { _: 'names tips all' }      // whichever stand there: a line of #TellWhoKeepsTheDNSOfADomain says by which name servers one is told
};
