# See a whole connector, for an app that does not exist

HomeBook does not exist. If it did, this is how it could be asked: its homes, their guests and stays, and the jobs of each home. Only the first line is missing, which says what app it speaks to.

- @ConnectorSaidAt https://developers.homebook.com/reference
- @ConnectorAddress https://api.homebook.com/v2
- @ConnectorHeader X-HomeBook-Version: 2026-11-01
- @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
- @ConnectorQuestion @PMSAPIKey Private key: under Settings, in API
- @ConnectorKeyBegins @PMSAPIKey hb_
- @ConnectorAMinute 60
- @ConnectorTry /me
- @ConnectorRowID account.id
- @ConnectorRowName account.name
- @ConnectorList @Listings /homes?limit=100&offset={{from}}
- @ConnectorRows items
- @ConnectorRowID id
- @ConnectorRowName name
- @PMSNickname name
- @PMSCity address.city
- @PMSBedrooms rooms.bedrooms
- @PMSBasePrice price, base_price, not 0
- @PMSActive on
- @Amenities offers
- @ConnectorList @Guests /people?limit=100&page={{page}}
- @ConnectorRows people
- @ConnectorRowID id
- @ConnectorRowName full_name
- @PMSFullName full_name
- @PMSEmail email
- @PMSPhone mobile, phone
- @ConnectorList @Reservations /stays
- @ConnectorRows data.stays
- @ConnectorNext data.next
- @ConnectorRowID id
- @ConnectorEvery 60
- @PMSConfirmationCode code
- @PMSCheckInDate arrives
- @PMSCheckOutDate leaves
- @Listings home.id
- @Guests person_id
- @ConnectorList @PMSTasks /homes/{{each}}/jobs
- @ConnectorEach @Listings
- @ConnectorRows jobs
- @ConnectorRowID id
- @PMSTaskTitle what
- @PMSTaskStatus state
- @Listings _each
- @ConnectorLookUp /search The homes, people and stays that hold these words. words: one or two of them
- @ConnectorAsks {"words": "{{words}}", "most": 20}
- @ConnectorLookUp /invoices?state={{state?}}&person={{person}} The invoices of one person. person: their id. state: open or paid
- @ConnectorStep Open Settings, then API
- @ConnectorStep Press New key, and copy it

#SeeAWholeConnector
