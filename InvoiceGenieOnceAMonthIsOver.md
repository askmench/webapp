# Make Genie's invoices once a month is over

The server looks whether a month is over, and makes its Genie invoices once. The invoices of a project that turned automatic billing on are then charged to its cards, once whoever manages the billing allowed it, and one that was refused is tried again some days later.

- @Loops 3600

#InvoiceGenieOnceAMonthIsOver @JobGenieBilling @PayPalInvoice @Paypal
