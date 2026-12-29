# Send an invoice for what somebody chose

Reference @PayPalInvoice where a part of a path is about money. When somebody finishes that part, PayPal emails them an invoice for what they chose. While they choose, they see its lines and its total so far.

- An intent says its price with @Price: once, for each night or for each person. A price below zero is a discount.
- Add a tax, the day it is due, and a part to pay now.
- What references @AfterPayment opens only once they have paid.
- When they change an answer before paying, the old invoice is cancelled and a new one is sent. The same invoice is never sent twice.
- The app lists what is owed, late, paid and cancelled, with the sum of each. PayPal tells Mench the moment an invoice is paid.
- An administrator, or whoever made the PayPal connection, writes the paths that send invoices.

#SendAnInvoiceFromAChoice
