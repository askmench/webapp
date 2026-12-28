Bring the homes of HomeBook in, with their guests and stays

Every home comes in with its address, its price and what it offers. Every stay comes in with its days, on the home it is at and with who stays there. (HomeBook does not exist: this is an example of how a connector is described. What Mench is, in full: https://mench.com/about)

@ConnectorSpeaksTo @HomeBook
@ConnectorAddress https://api.homebook.com/v2
@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
@ConnectorAMinute 60
@ConnectorTry /me
@ConnectorRowID user.id
@ConnectorRowName user.name

@ConnectorList @Listings /homes?limit=100&offset={{from}}
@ConnectorRows items
@ConnectorRowID id
@ConnectorRowName name
@PMSNickname name
@PMSCity address.city
@PMSBedrooms rooms.bedrooms
@PMSBasePrice price, base_price, not 0
@PMSActive on
@Amenities offers

@ConnectorList @Guests /people?limit=100&page={{page}}
@ConnectorRows people
@ConnectorRowID id
@ConnectorRowName full_name
@PMSFullName full_name
@PMSEmail email
@PMSPhone mobile, phone

@ConnectorList @Reservations /stays
@ConnectorRows data.stays
@ConnectorNext data.next
@ConnectorRowID id
@ConnectorEvery 60
@PMSConfirmationCode code
@PMSCheckInDate arrives
@PMSCheckOutDate leaves
@Listings home.id
@Guests person_id

@ConnectorLookUp /invoices?state={{state?}}&person={{person}} The invoices of one person. person: their id. state: open or paid
@ConnectorStep Open Settings, then API
@ConnectorStep Press New key, and copy it
