# Keep secrets secret, and every other setting on Mench

Whenever a key, a password or a member's private detail is involved.

#KeepSecretsSecret @Skills @MENCH @Connectors

## Keep two settings on the server, and everything else on Mench

Whenever something would be set on the server.

The server is told where its database is and holds one key of its own, which signs every session and opens every private value. That key is never changed or deleted: everything private would be lost with it. Everything else is on Mench: who the administrators are, each site's texts, and every outside service as a connection a member made, its credentials kept as private values.
Agreed with Shervin on 12 December 2026.

#KeepTwoSettingsOnTheServer @Skills @MENCH @Connectors

## Show a private value to nobody it is not for

Whenever an email address, a phone number, a credential or a limited intent is read.

A private value is shown to the member it belongs to and to whoever they let read it. It never appears in a log, a test, a commit or an answer of an AI. On which lists somebody stands is told to them, to whoever runs that list and to administrators, and whom they follow to everybody. A credential is opened one at a time, by its member, signed in on the site: never by a key, an agent or a loop.

#ShowAPrivateValueToNobodyElse @Skills @MENCH @Connectors

## Never put a key, a password or an address of the database in the code, which anyone can read

Before anything is added to the repository.

The code of Mench is public. A key, a token, a password or a database's address that is written there is known to everyone from that moment, and stays in its history. What needs one asks Mench for the connection a member made.

#NeverPutASecretInTheCode @Skills @MENCH @OpenSource @GitHub

## Never share the database: a Mench of one's own starts from a fork

Whenever somebody wants a copy of Mench or of its data.

A fork carries the structure and the basic entities and skills, and nothing of any member. The database itself is reached by the server alone.

#NeverShareTheDatabase @Skills @MENCH @fork
