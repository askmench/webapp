# Read which services run at Render

Render runs websites and programs, each as a service. Which services an account has is read every half hour: what each is called and what it is, where it runs and at which address, which repository it is built from, and whether it is on. The value of an environment variable is never read.

- @ConnectorSpeaksTo @Render
- @ConnectorSaidAt https://api-docs.render.com/reference/introduction
- @ConnectorAddress https://api.render.com/v1
- @ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
- @ConnectorKeyBegins @PMSAPIKey rnd_
- @ConnectorAMinute 240
- @ConnectorTry /owners?limit=100
- @ConnectorRowID 0.owner.id
- @ConnectorRowName 0.owner.name

- @ConnectorList @PMSServices /services?includePreviews=false&limit=100&cursor={{next?}}
- @ConnectorNext -1.cursor
- @ConnectorRowID service.id
- @ConnectorRowName service.name
- @ConnectorEvery 30
- @PMSTitle service.name
- @PMSServiceType service.type
- @ConnectorMeans web_service: Web service, static_site: Static site, private_service: Private service, background_worker: Background worker, cron_job: Cron job
- @PMSServicePlan service.serviceDetails.plan
- @PMSRegion service.serviceDetails.region
- @PMSRuntime service.serviceDetails.runtime, service.serviceDetails.env
- @PMSWebAddress service.serviceDetails.url
- @PMSRepository service.repo
- @PMSBranch service.branch
- @PMSAutoDeploy service.autoDeploy
- @ConnectorMeans yes: Yes, no: No
- @PMSActive service.suspended
- @ConnectorMeans not_suspended: Yes, suspended: No
- @PMSCreatedAt service.createdAt
- @PMSUpdatedAt service.updatedAt

- @ConnectorStep Open Account Settings, then API Keys
- @ConnectorStep Press Create API Key, and copy it: Render shows it once. It opens every team you belong to. Connecting changes nothing at Render.

#ReadTheServicesOfRender @Connectors
