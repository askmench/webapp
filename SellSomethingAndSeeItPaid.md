# Sell something, and see it paid

Reference @PayPalInvoice in the intent that starts the part of a path an invoice is made from. What a reader picks there that has a price is added up, and PayPal emails them the invoice when they finish that part. A price can be for each night or each person, with a tax, a discount, and a part due now. An intent that references @AfterPayment opens only once they have paid.

Your invoices then stand in one list: who owes, who is late, and who has paid, as soon as PayPal says so.

#SellSomethingAndSeeItPaid @PayPalInvoice @AfterPayment
