// The app of one site, made of what `kit` holds of it: its name, its colors, its words, its icon. What Mench is, in full: https://mench.com/about
//   gradle assembleRelease -Psite=https://<the address of the site> -Pcalled="<its name>" -Pid=<its name in the store> -Pkit=<a folder with site.json, words.json and res/>
// With none of these it is the made-up site of trial/, which node trial/site.js answers for.
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android"); id("org.jetbrains.kotlin.plugin.compose") }

val site = (findProperty("site") ?: "http://10.0.2.2:8787").toString()
val kit = rootProject.file((findProperty("kit") ?: "../trial/kit").toString())

android {
    namespace = "com.mench.phone"
    compileSdk = 36
    defaultConfig {
        applicationId = (findProperty("id") ?: "com.mench.phone.trial").toString(); minSdk = 26; targetSdk = 36
        versionCode = (findProperty("number") ?: "1").toString().toInt(); versionName = "1.$versionCode"
        buildConfigField("String", "SITE", "\"$site\"")
        manifestPlaceholders += mapOf("name" to (findProperty("called") ?: "Harbour Homes").toString(), "host" to site.substringAfter("//").substringBefore(":"), "clear" to site.startsWith("http://").toString())
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    buildFeatures { compose = true; buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    sourceSets["main"].kotlin.srcDirs("src/main/kotlin")
    sourceSets["main"].assets.srcDirs("../../shared", kit)
    if (kit.resolve("res").exists()) sourceSets["main"].res.srcDirs("src/main/res", kit.resolve("res"))
    sourceSets["androidTest"].kotlin.srcDirs("src/androidTest/kotlin")
    buildTypes { release { isMinifyEnabled = true; isShrinkResources = true; proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt")) } }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}" }
    lint { checkReleaseBuilds = false }
}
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
