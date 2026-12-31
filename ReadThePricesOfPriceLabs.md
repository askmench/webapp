# Read what PriceLabs works out for each listing

PriceLabs works out what each night of a listing costs. What it holds of each listing is read once an hour, and written on the listing that your PMS brought in: its base, lowest and highest price, the base it recommends, whether it sends its prices to the PMS, and when it last did. Once a day the same list says how booked each listing is, and how booked its market.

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

- @ConnectorList @PMSOccupancies /v1/listings
- @ConnectorRows listings
- @ConnectorRowOf pms, id
- @ConnectorRowName name
- @ConnectorEvery 1440
- @OccupancyNext30 occupancy_next_30, adjusted_occupancy_next_30
- @OccupancyMarket30 market_occupancy_next_30, market_adjusted_occupancy_next_30
- @OccupancyNext7 occupancy_next_7, adjusted_occupancy_next_7
- @OccupancyMarket7 market_occupancy_next_7, market_adjusted_occupancy_next_7
- @OccupancyIndex30 mpi_next_30
- @OccupancyLastBooked last_booked_date
- @OccupancyPickup7 booking_pickup_unique_past_7
- @OccupancyPickup30 booking_pickup_unique_past_30
- @PMSPricingTags tags
- @PMSPricingHidden isHidden, not No
- @ConnectorStep Open Account Settings, then API Details
- @ConnectorStep Press Get PriceLabs API Key, and copy it. Connect your PMS first: prices are read onto the listings it brought in.

#ReadThePricesOfPriceLabs @Connectors
