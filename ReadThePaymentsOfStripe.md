# Read what was paid through Stripe

Stripe takes the cards of whoever pays a business. Its account comes in with what it is called, its email, its country and its currency. Every four hours so does each payment of the last two years that was taken, less what was given back: Payout Monitor finds it again among the bookings. Of whoever paid, nothing comes in but what tells one payer from another, and no card is ever seen here.

- @ConnectorSpeaksTo @Stripe
- @ConnectorSaidAt https://docs.stripe.com/api/charges/list
- @ConnectorAddress https://api.stripe.com
- @ConnectorHeader Stripe-Version: 2022-11-15
- @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
- @ConnectorKeyBegins @PMSAPIKey sk_live_, sk_test_, rk_live_, rk_test_
- @ConnectorAMinute 1200
- @ConnectorTry /v1/account
- @ConnectorRowID id
- @ConnectorRowName settings.dashboard.display_name, business_profile.name, id
- @PMSAccountName settings.dashboard.display_name, business_profile.name, id
- @PMSAccountEmail email
- @PMSAccountCurrency default_currency
- @PMSAccountCountry country

- @ConnectorList @PMSTransactions /v1/charges?limit=100&created[gte]={{today-730:seconds}}&starting_after={{next?}}
- @ConnectorRows data
- @ConnectorNext data.-1.id
- @ConnectorRowID id
- @ConnectorEvery 240
- @PMSTransactionDate created
- @PMSTransactionAmount amount_captured/100
- @PMSCurrency currency
- @PMSTransactionText description, calculated_statement_descriptor
- @PMSTransactionDetails metadata.*
- @PMSTransactionID id

- @ConnectorStep Stay in live mode, under API keys
- @ConnectorStep Press Create restricted key, with write on Customers, Checkout Sessions, Payment Intents and Payment Methods, and read on Charges and Refunds and on Disputes. To be paid for an agent by the month, add write on Products, Prices and Subscriptions. Copy it: it is shown once. The secret key works too, and opens everything.

#ReadThePaymentsOfStripe @Connectors
