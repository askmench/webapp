/* code | name as a sentence says it | short name for hashtags and handles | the place on Mench | app's name | its law's name in a citation | the tax office | real estate licences | human rights | anybody else who enforces something here, question=name */
const T = `
US|the USA|USA|USA|USA||Internal Revenue Service||U.S. Department of Justice|price=Federal Trade Commission;data=Federal Trade Commission;text=Federal Communications Commission;work=U.S. Department of Labor;pool=Consumer Product Safety Commission
CA|Canada|Canada|Canada|Canada||Canada Revenue Agency|||price=Competition Bureau;leak=Privacy Commissioner of Canada;data=Privacy Commissioner of Canada;text=Canadian Radio-television and Telecommunications Commission
AL|Alabama|Alabama|Alabama|Alabama|Ala. Code §|Alabama Department of Revenue|Alabama Real Estate Commission||
AK|Alaska|Alaska|Alaska|Alaska|Alaska Stat. §||Alaska Real Estate Commission|Alaska State Commission for Human Rights|lic=Alaska Department of Commerce, Community, and Economic Development
AZ|Arizona|Arizona|Arizona|Arizona|A.R.S. §|Arizona Department of Revenue|Arizona Department of Real Estate||
AR|Arkansas|Arkansas|Arkansas|Arkansas|Ark. Code §|Arkansas Department of Finance and Administration|Arkansas Real Estate Commission||
CA-S|California|California|California|California||California Franchise Tax Board|California Department of Real Estate|California Civil Rights Department|data=California Privacy Protection Agency;leak=California Attorney General
CO|Colorado|Colorado|Colorado|Colorado|C.R.S. §|Colorado Department of Revenue|Colorado Division of Real Estate|Colorado Civil Rights Division|
CT|Connecticut|Connecticut|Connecticut|Connecticut|Conn. Gen. Stat.|Connecticut Department of Revenue Services|Connecticut Department of Consumer Protection|Connecticut Commission on Human Rights and Opportunities|
DE|Delaware|Delaware|Delaware|Delaware|Del. Code|Delaware Division of Revenue|Delaware Real Estate Commission||
DC|the District of Columbia|DC|DistrictOfColumbiaUSA|DC|D.C. Code §|DC Office of Tax and Revenue|DC Department of Licensing and Consumer Protection|DC Office of Human Rights|lic=DC Department of Licensing and Consumer Protection;num=DC Department of Licensing and Consumer Protection;home=DC Department of Licensing and Consumer Protection;reg=DC Department of Licensing and Consumer Protection
FL|Florida|Florida|Florida|Florida|Fla. Stat. §|Florida Department of Revenue|Florida Real Estate Commission|Florida Commission on Human Relations|lic=Florida Division of Hotels and Restaurants;reg=Florida Division of Hotels and Restaurants;traf=Florida Division of Hotels and Restaurants
GA|Georgia|Georgia|GeorgiaState|Georgia|O.C.G.A. §|Georgia Department of Revenue|Georgia Real Estate Commission||
HI|Hawaii|Hawaii|Hawaii|Hawaii|HRS §|Hawaii Department of Taxation|Hawaii Real Estate Commission|Hawaii Civil Rights Commission|
ID|Idaho|Idaho|Idaho|Idaho|Idaho Code §|Idaho State Tax Commission|Idaho Real Estate Commission|Idaho Commission on Human Rights|
IL|Illinois|Illinois|Illinois|Illinois||Illinois Department of Revenue|Illinois Department of Financial and Professional Regulation|Illinois Department of Human Rights|traf=Illinois Department of Human Services
IN|Indiana|Indiana|Indiana|Indiana|Ind. Code §|Indiana Department of Revenue|Indiana Real Estate Commission|Indiana Civil Rights Commission|
IA|Iowa|Iowa|Iowa|Iowa|Iowa Code §|Iowa Department of Revenue|Iowa Real Estate Commission|Iowa Office of Civil Rights|
KS|Kansas|Kansas|Kansas|Kansas|K.S.A.|Kansas Department of Revenue|Kansas Real Estate Commission|Kansas Human Rights Commission|lic=Kansas Department of Agriculture
KY|Kentucky|Kentucky|Kentucky|Kentucky|KRS|Kentucky Department of Revenue|Kentucky Real Estate Commission|Kentucky Commission on Human Rights|
LA|Louisiana|Louisiana|Louisiana|Louisiana|La. R.S.|Louisiana Department of Revenue|Louisiana Real Estate Commission|Louisiana Commission on Human Rights|
ME|Maine|Maine|Maine|Maine|Me. Rev. Stat.|Maine Revenue Services|Maine Real Estate Commission|Maine Human Rights Commission|lic=Maine Department of Health and Human Services
MD|Maryland|Maryland|Maryland|Maryland||Comptroller of Maryland|Maryland Real Estate Commission|Maryland Commission on Civil Rights|
MA|Massachusetts|Massachusetts|Massachusetts|Massachusetts|Mass. Gen. Laws|Massachusetts Department of Revenue|Massachusetts Board of Real Estate Brokers and Salespersons|Massachusetts Commission Against Discrimination|lic=Massachusetts Department of Revenue
MI|Michigan|Michigan|Michigan|Michigan|MCL|Michigan Department of Treasury|Michigan Department of Licensing and Regulatory Affairs|Michigan Department of Civil Rights|
MN|Minnesota|Minnesota|Minnesota|Minnesota|Minn. Stat. §|Minnesota Department of Revenue|Minnesota Department of Commerce|Minnesota Department of Human Rights|lic=Minnesota Department of Health;traf=Minnesota Department of Health
MS|Mississippi|Mississippi|Mississippi|Mississippi|Miss. Code §|Mississippi Department of Revenue|Mississippi Real Estate Commission||
MO|Missouri|Missouri|Missouri|Missouri|RSMo §|Missouri Department of Revenue|Missouri Real Estate Commission|Missouri Commission on Human Rights|lic=Missouri Department of Health and Senior Services
MT|Montana|Montana|Montana|Montana|MCA §|Montana Department of Revenue|Montana Board of Realty Regulation|Montana Human Rights Bureau|lic=Montana Department of Public Health and Human Services
NE|Nebraska|Nebraska|Nebraska|Nebraska|Neb. Rev. Stat. §|Nebraska Department of Revenue|Nebraska Real Estate Commission|Nebraska Equal Opportunity Commission|
NV|Nevada|Nevada|Nevada|Nevada|NRS|Nevada Department of Taxation|Nevada Real Estate Division|Nevada Equal Rights Commission|
NH|New Hampshire|NewHampshire|NewHampshire|New Hampshire|RSA|New Hampshire Department of Revenue Administration|New Hampshire Real Estate Commission|New Hampshire Commission for Human Rights|
NJ|New Jersey|NewJersey|NewJersey|New Jersey|N.J.S.A.|New Jersey Division of Taxation|New Jersey Real Estate Commission|New Jersey Division on Civil Rights|
NM|New Mexico|NewMexico|NewMexico|New Mexico|NMSA §|New Mexico Taxation and Revenue Department|New Mexico Real Estate Commission|New Mexico Human Rights Bureau|
NY|New York|NewYork|NewYorkState|New York||New York State Department of Taxation and Finance|New York Department of State|New York State Division of Human Rights|
NC|North Carolina|NorthCarolina|NorthCarolina|North Carolina|N.C.G.S. §|North Carolina Department of Revenue|North Carolina Real Estate Commission||
ND|North Dakota|NorthDakota|NorthDakota|North Dakota|N.D.C.C. §|North Dakota Office of State Tax Commissioner|North Dakota Real Estate Commission|North Dakota Department of Labor and Human Rights|comp=North Dakota Workforce Safety and Insurance
OH|Ohio|Ohio|Ohio|Ohio|O.R.C. §|Ohio Department of Taxation|Ohio Division of Real Estate and Professional Licensing|Ohio Civil Rights Commission|
OK|Oklahoma|Oklahoma|Oklahoma|Oklahoma|Okla. Stat. tit.|Oklahoma Tax Commission|Oklahoma Real Estate Commission||
OR|Oregon|Oregon|Oregon|Oregon|ORS|Oregon Department of Revenue|Oregon Real Estate Agency|Oregon Bureau of Labor and Industries|
PA|Pennsylvania|Pennsylvania|Pennsylvania|Pennsylvania||Pennsylvania Department of Revenue|Pennsylvania State Real Estate Commission|Pennsylvania Human Relations Commission|
RI|Rhode Island|RhodeIsland|RhodeIsland|Rhode Island|R.I. Gen. Laws §|Rhode Island Division of Taxation|Rhode Island Department of Business Regulation|Rhode Island Commission for Human Rights|lic=Rhode Island Department of Business Regulation;num=Rhode Island Department of Business Regulation
SC|South Carolina|SouthCarolina|SouthCarolina|South Carolina|S.C. Code §|South Carolina Department of Revenue|South Carolina Real Estate Commission|South Carolina Human Affairs Commission|
SD|South Dakota|SouthDakota|SouthDakota|South Dakota|SDCL|South Dakota Department of Revenue|South Dakota Real Estate Commission|South Dakota Division of Human Rights|lic=South Dakota Department of Health
TN|Tennessee|Tennessee|Tennessee|Tennessee|Tenn. Code §|Tennessee Department of Revenue|Tennessee Real Estate Commission||
TX|Texas|Texas|Texas|Texas||Texas Comptroller of Public Accounts|Texas Real Estate Commission||
UT|Utah|Utah|Utah|Utah|Utah Code §|Utah State Tax Commission|Utah Division of Real Estate|Utah Antidiscrimination and Labor Division|
VT|Vermont|Vermont|Vermont|Vermont|Vt. Stat. tit.|Vermont Department of Taxes||Vermont Human Rights Commission|other=Vermont Department of Health
VA|Virginia|Virginia|Virginia|Virginia|Va. Code §|Virginia Department of Taxation|Virginia Real Estate Board|Virginia Office of Civil Rights|
WA|Washington|Washington|Washington|Washington|RCW|Washington State Department of Revenue|Washington State Department of Licensing|Washington State Human Rights Commission|comp=Washington State Department of Labor and Industries
WV|West Virginia|WestVirginia|WestVirginia|West Virginia|W. Va. Code §|West Virginia Tax Division|West Virginia Real Estate Commission|West Virginia Human Rights Commission|
WI|Wisconsin|Wisconsin|Wisconsin|Wisconsin|Wis. Stat. §|Wisconsin Department of Revenue|Wisconsin Department of Safety and Professional Services|Wisconsin Equal Rights Division|lic=Wisconsin Department of Agriculture, Trade and Consumer Protection
WY|Wyoming|Wyoming|Wyoming|Wyoming|Wyo. Stat. §|Wyoming Department of Revenue|Wyoming Real Estate Commission||
BC|British Columbia|BC|BritishColumbia|BC||BC Ministry of Finance|BC Financial Services Authority|BC Human Rights Tribunal|lic=BC Short-Term Rental Branch;home=BC Short-Term Rental Branch;num=BC Short-Term Rental Branch;other=BC Short-Term Rental Branch;data=Information and Privacy Commissioner for BC;comp=WorkSafeBC;ten=BC Residential Tenancy Branch
AB|Alberta|Alberta|Alberta|Alberta||Alberta Treasury Board and Finance|Real Estate Council of Alberta|Alberta Human Rights Commission|leak=Information and Privacy Commissioner of Alberta;data=Information and Privacy Commissioner of Alberta;comp=Workers’ Compensation Board of Alberta
SK|Saskatchewan|Saskatchewan|Saskatchewan|Saskatchewan||Saskatchewan Ministry of Finance|Saskatchewan Real Estate Commission|Saskatchewan Human Rights Commission|comp=Saskatchewan Workers’ Compensation Board
MB|Manitoba|Manitoba|Manitoba|Manitoba||Manitoba Finance||Manitoba Human Rights Commission|comp=Workers Compensation Board of Manitoba
ON|Ontario|Ontario|Ontario|Ontario||Ontario Ministry of Finance|Real Estate Council of Ontario|Human Rights Tribunal of Ontario|comp=Workplace Safety and Insurance Board
QC|Quebec|Quebec|Quebec|Quebec||Revenu Québec||Commission des droits de la personne et des droits de la jeunesse|lic=Corporation de l’industrie touristique du Québec;num=Corporation de l’industrie touristique du Québec;ins=Corporation de l’industrie touristique du Québec;leak=Commission d’accès à l’information;data=Commission d’accès à l’information;price=Office de la protection du consommateur;comp=CNESST;other=Office québécois de la langue française
NB|New Brunswick|NewBrunswick|NewBrunswick|New Brunswick||||New Brunswick Human Rights Commission|comp=WorkSafeNB
NS|Nova Scotia|NovaScotia|NovaScotia|Nova Scotia||||Nova Scotia Human Rights Commission|lic=Service Nova Scotia;num=Service Nova Scotia;comp=Workers’ Compensation Board of Nova Scotia
PE|Prince Edward Island|PEI|PrinceEdwardIsland|Prince Edward Island||||PEI Human Rights Commission|lic=Tourism PEI;num=Tourism PEI
NL|Newfoundland and Labrador|Newfoundland|NewfoundlandAndLabrador|Newfoundland and Labrador||||Human Rights Commission of Newfoundland and Labrador|lic=Newfoundland and Labrador Department of Tourism;reg=Newfoundland and Labrador Department of Tourism
YT|Yukon|Yukon|Yukon|Yukon||||Yukon Human Rights Commission|
NT|the Northwest Territories|NorthwestTerritories|NorthwestTerritoriesCanada|Northwest Territories||||Northwest Territories Human Rights Commission|lic=Industry, Tourism and Investment of the Northwest Territories
NU|Nunavut|Nunavut|Nunavut|Nunavut||||Nunavut Human Rights Tribunal|lic=Nunavut Department of Economic Development and Transportation
`
const PLACES = new Map(T.trim().split('\n').map(l => { const [code, name, short, place, app, cite, tax, estate, rights, more] = l.split('|'); return [code, { code, name, short, place, app, cite, tax, estate, rights, more: Object.fromEntries((more || '').split(';').filter(Boolean).map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)] })) }] }))
const CANADA = new Set('CA BC AB SK MB ON QC NB NS PE NL YT NT NU'.split(' '))
module.exports = { PLACES, CANADA }
