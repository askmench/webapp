# Read what PriceLabs works out for each listing

PriceLabs works out what each night of a listing costs. What it holds of each listing is read once an hour, and written on the listing that your PMS brought in: its base, lowest and highest price, the base it recommends, whether it sends its prices to the PMS, and when it last did.

- @ConnectorSpeaksTo @PriceLabs
- @ConnectorAddress https://api.pricelabs.co
- @ConnectorKey X-API-Key: {{@PMSAPIKey}}
- @ConnectorAMinute 60
- @ConnectorList @Listings /v1/listings
- @ConnectorRows listings
- @ConnectorRowOf pms, id
- @ConnectorRowName name
- @ConnectorEvery 60
- @PMSBasePrice base, not 0, not -1
- @PMSMinPrice min, not 0, not -1
- @PMSMaxPrice max, not 0, not -1
- @PMSCurrency currency
- @PMSRecommendedBasePrice recommended_base_price, recommended_base, recommendedBasePrice, not 0, not -1
- @PMSPriceSync push_enabled
- @PMSPricesPushedAt last_date_pushed
- @PMSPricingGroup group
- @PMSPricingSubgroup subgroup
- @ConnectorStep Open Account Settings, then API Details
- @ConnectorStep Press Get PriceLabs API Key, and copy it. Connect your PMS first: prices are read onto the listings it brought in.

#ReadThePricesOfPriceLabs @Connectors
