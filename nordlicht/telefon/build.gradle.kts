plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Gemeinsame Nordlicht-Bausteine (Himmel, Glas, Dialoge, Statusleiste, Updater) aus dem Startbildschirm
val shared = listOf("Theme.kt", "Ui.kt", "Overlay.kt", "SwipeClose.kt", "AuroraView.kt", "StatusBar.kt", "NordActivity.kt", "Search.kt", "Updater.kt")
val sharedDir = layout.buildDirectory.dir("generated/nordlicht-shared")
val copyShared by tasks.registering(Sync::class) {
    from("../app/src/main/java/de/nordlicht/os") { include(shared) }
    into(sharedDir.map { it.dir("de/nordlicht/os") })
}

android {
    // gleicher Namensraum wie der Startbildschirm, damit die gemeinsamen Dateien passen
    namespace = "de.nordlicht.os"
    compileSdk = 35

    defaultConfig {
        applicationId = "de.nordlicht.telefon"
        minSdk = 29
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
        buildConfigField("String", "UPDATE_URL", "\"https://www.wunsch-fabrik.dk/kalender/nordlicht/telefon/\"")
        buildConfigField("String", "APP_NAME", "\"Nordlicht Telefon\"")
    }
    sourceSets["main"].java.srcDir(sharedDir)

    signingConfigs {
        create("release") {
            storeFile = file("../keystore/nordlicht.jks")
            storePassword = "nordlicht"
            keyAlias = "nordlicht"
            keyPassword = "nordlicht"
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    lint { abortOnError = false; checkReleaseBuilds = false }
}

tasks.named("preBuild") { dependsOn(copyShared) }
tasks.matching { it.name.startsWith("compile") }.configureEach { dependsOn(copyShared) }

android.testOptions.unitTests.isReturnDefaultValues = true
android.testOptions.unitTests.isIncludeAndroidResources = true
dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.14.1")
}
val robolectricDeps: Configuration by configurations.creating
dependencies { robolectricDeps("org.robolectric:android-all-instrumented:14-robolectric-10818077-i7"); robolectricDeps("org.robolectric:android-all-instrumented:15-robolectric-12650502-i7") }
val robolectricDir = layout.buildDirectory.dir("robolectric-deps")
val copyRobolectric by tasks.registering(Copy::class) { from(robolectricDeps); into(robolectricDir) }
tasks.withType<Test>().configureEach {
    dependsOn(copyRobolectric)
    systemProperty("robolectric.offline", "true")
    systemProperty("robolectric.dependency.dir", robolectricDir.get().asFile.absolutePath)
}
