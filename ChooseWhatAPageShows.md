# Choose what the page of an entity or an intent shows

Under every entity and every intent stands a row of lists, one for each kind of link it has: whom it follows and who follows it, what comes next and what came before, its mentions, its views.
On the page of one you made or run, press the three dots and choose Customize Menu. Carry a list up or down, and switch off the ones that do not belong there. The page opens on the first that holds something. Nothing is hidden by it: a list that is left out still opens at its address, for whoever may read it. Reset to default gives the page the menu every other has.

#ChooseWhatAPageShows @CustomizeMenu

## Make a list on a page without code

The page of an entity or an intent can have a list that no code was written for. @ListingsHere is one: it stands on the page of every place that has listings.

1. Make an entity for it, with its name, its picture and what it lists. Place it under @EntityMenuChoices, or under @IntentMenuChoices for the page of an intent.
2. Place under it the type of link it lists. @ListingsHere has @LocateEntity, by which one thing lies in another.
3. To list only one kind of thing, place that under it too. @ListingsHere has @Listings, so it lists what stands under that and nothing else. A list of intents then holds the ones that reference it. And with a field of @Facts under it, such as Birthplace, it lists only what is linked by a link that says so: who was born in a city.
4. Choose it for one page with Customize Menu, or for every page in the default menu, in the Entity Editor of @Entities.

A list is a part of one that is there already, and shows nobody more than that one does. It lists what stands under the entity whose page it is, unless its value under @EntityMenuChoices names another list: @Followings for what that entity stands under, @Mentions for the intents that reference it. On the page of an intent it lists what comes next, or with @PreviousIntents what came before. A page where it holds nothing does not show it.

#MakeAListOfAPageWithoutCode
