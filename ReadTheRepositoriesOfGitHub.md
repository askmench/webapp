# Read which repositories a GitHub account reaches

GitHub keeps code in repositories. Which of them a sign-in reaches is read once an hour: what each is called and is about, who can see it, the language it is written in, the branch it opens on, and when it last changed. None of the code itself is written on Mench.

- @ConnectorSpeaksTo @GitHub
- @ConnectorSaidAt https://docs.github.com/en/rest/repos/repos
- @ConnectorSaidAt https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- @ConnectorAddress https://api.github.com
- @ConnectorHeader X-GitHub-Api-Version: 2022-11-28
- @ConnectorSignIn https://github.com/login/oauth/authorize?scope=repo offline_access&allow_signup=false
- @ConnectorToken https://github.com/login/oauth/access_token?client_id={{@ClientID}}&client_secret={{@ClientSecret}}
- @ConnectorAMinute 900
- @ConnectorTry /user
- @ConnectorRowID id
- @ConnectorRowName login, name

- @ConnectorList @PMSRepositories /user/repos?per_page=100&sort=pushed
- @ConnectorNext Link
- @ConnectorRowID id
- @ConnectorRowName full_name
- @ConnectorEvery 60
- @PMSTitle full_name
- @PMSAbout description
- @PMSVisibility private
- @ConnectorMeans true: Private, false: Public
- @PMSCodeLanguage language
- @PMSBranch default_branch
- @PMSWebAddress html_url
- @PMSActive archived
- @ConnectorMeans true: No, false: Yes
- @PMSPushedAt pushed_at
- @PMSCreatedAt created_at

- @ConnectorStep Open OAuth Apps, and press New OAuth App
- @ConnectorStep Its homepage is your site's address, and its callback the address below. Then copy its client ID and a new client secret. To reach chosen repositories only, make a GitHub App instead, with Contents and Pull requests set to read and write.

#ReadTheRepositoriesOfGitHub @Connectors
