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
- @ConnectorLookUp /records?limit=20&offset={{skip?}}&select=businesstradename,businesstype,localarea,numberofemployees,issueddate&refine=status:Issued&refine=localarea:{{area?}}&where=search(businesstradename,"{{words}}")&where=not(search(businesstype,"Short-term"))&order_by=-issueddate Businesses with a license, by words in the name they trade under: what kind each is, its neighborhood and how many work there. words: one or two, such as cleaning. area: a neighborhood as the city writes it, such as Kitsilano. How they are reached is not said: look for their own page
- @ConnectorLookUp /exports/json?limit=40&select=businessname,businesstype,localarea,numberofemployees,issueddate&refine=status:Issued&refine=localarea:{{area?}}&where=search(businessname,"{{words}}")&where=not(startswith(businessname,"("))&where=not(search(businesstype,"Short-term"))&order_by=-issueddate The same of companies, by words in their registered name: many have no other. words: one or two. area: a neighborhood

#SeeWhatTheCitySaysOfEachLicense @Connectors
