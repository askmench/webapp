  // Saved: the notes a member pressed the bookmark under, newest first.
  views.saved = async () => {
    if (!ME) return signInFirst();
    document.title = W('saved') + ' | ' + SITE.name;
    const s = await get('/api/saved');
    return appHead('saved') + (s.posts.length ? listOf(s) + (s.more ? moreAt('/api/saved?before=' + s.more) : '') : empty(Tx('SayNothingHereYet', "Nothing here yet"), Tx('SayPressTheBookmarkUnderANoteAndItIsKeptHere8dhf', "Press the bookmark under {a note} and it is kept here.")));
  };
