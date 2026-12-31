// The Android app. What Mench is, in full: https://mench.com/about
pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "mench"
include(":app")
