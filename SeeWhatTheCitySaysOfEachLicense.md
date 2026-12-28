# See what the city says of each license, so that none ends unseen

The city lists every business license for everyone, and renews that list once a day. What it says of the number a listing holds is written on that listing, and Licenses shows it: whether the license stands, its last day, and who holds it.

- @ConnectorSpeaksTo @VancouverLicenses
- @ConnectorAddress https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets/business-licences
- @ConnectorList @Listings /records?limit=100&offset={{from}}&where=licencenumber in ("{{values}}")&order_by=licencersn
- @ConnectorRows results
- @ConnectorFinds @PMSBookingLicenseNumber, @PMSLicenseNumber licencenumber
- @ConnectorWhere @PMSCity Vancouver
- @ConnectorUnknown @CityLicenseState Not on the list
- @ConnectorEvery 720
- @CityLicenseState status
- @CityLicenseUntil expireddate
- @CityLicenseHolder businessname, businesstradename

#SeeWhatTheCitySaysOfEachLicense @Connectors
