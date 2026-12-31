// The app of one site, made of what `kit` holds of it: its name, its colors, its words, its icon. What Mench is, in full: https://mench.com/about
//   gradle assembleRelease -Pkit=../apps/superhost      a folder with app.json (its address, its name under the icon, its name in the store), site.json and words.json (GET /api/phone/site) and res/ (tools/kit.sh)
// With none it is the made-up site of trial/, which node trial/site.js answers for.
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android"); id("org.jetbrains.kotlin.plugin.compose") }

val kit = rootProject.file((findProperty("kit") ?: "../trial/kit").toString())
val app = groovy.json.JsonSlurper().parse(kit.resolve("app.json")) as Map<*, *>
val site = app["site"].toString()

android {
    namespace = "com.mench.phone"
    compileSdk = 36
    defaultConfig {
        applicationId = app["id"].toString(); minSdk = 26; targetSdk = 36
        versionCode = (findProperty("number") ?: "1").toString().toInt(); versionName = "1.$versionCode"
        buildConfigField("String", "SITE", "\"$site\"")
        manifestPlaceholders += mapOf("name" to app["called"].toString(), "host" to site.substringAfter("//").substringBefore(":"), "clear" to site.startsWith("http://").toString())
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    buildFeatures { compose = true; buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    sourceSets["main"].kotlin.srcDirs("src/main/kotlin")
    sourceSets["main"].assets.srcDirs("../../shared", layout.buildDirectory.dir("kit"))
    sourceSets["main"].res.srcDirs("src/main/res", kit.resolve("res"))
    sourceSets["androidTest"].kotlin.srcDirs("src/androidTest/kotlin")
    // (signed with the key the machine is given, and otherwise with one for trials, which no store takes)
    val key = System.getenv("KEYSTORE"); if (key != null) signingConfigs { create("own") { storeFile = file(key); storePassword = System.getenv("KEYSTORE_PASSWORD"); keyAlias = System.getenv("KEY_ALIAS"); keyPassword = System.getenv("KEY_PASSWORD") } }
    buildTypes { release { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt")); signingConfig = signingConfigs.getByName(if (key != null) "own" else "debug") } }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}" }
    lint { checkReleaseBuilds = false }
}
// (of the kit only what the app reads goes into it)
val kept by tasks.registering(Copy::class) { from(kit) { include("site.json", "words.json") }; into(layout.buildDirectory.dir("kit")) }
tasks.named("preBuild") { dependsOn(kept) }
kotlin { jvmToolchain(21); compilerOptions { jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17 } }
dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.06.01"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.activity:activity-compose:1.10.1")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.9.1")
    implementation("androidx.work:work-runtime-ktx:2.10.2")
    implementation("androidx.camera:camera-camera2:1.4.2")
    implementation("androidx.camera:camera-lifecycle:1.4.2")
    implementation("androidx.camera:camera-view:1.4.2")
    androidTestImplementation(platform("androidx.compose:compose-bom:2025.06.01"))
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test:rules:1.6.1")
    androidTestImplementation("androidx.test.uiautomator:uiautomator:2.3.0")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}
