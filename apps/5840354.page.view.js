  views.vault = async () => {
    if (!ME) return signInFirst();
    document.title = W('Credentials') + ' | ' + SITE.name;
    const r = await get('/api/vault');
    if (!r || r.error || !r.rows) return appHead('Credentials') + empty(Tx('SayTheVaultIsClosed', "The {vault} is closed"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    vaultRows = r.rows;
    return appHead('Credentials', '<b class="hnum" data-vtotal>' + n(r.total) + '</b>') + vaultBody(r);
  };
