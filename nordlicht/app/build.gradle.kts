import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Zugang zum Familienkalender – liegt in secret.properties (nicht im Repository)
val secret = Properties().apply {
    val f = rootProject.file("secret.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "de.nordlicht.os"
    compileSdk = 35

    defaultConfig {
        applicationId = "de.nordlicht.os"
        minSdk = 29
        targetSdk = 35
        versionCode = 10
        versionName = "3.7"
        buildConfigField("String", "UPDATE_URL", "\"https://www.wunsch-fabrik.dk/kalender/nordlicht/\"")
        buildConfigField("String", "APP_NAME", "\"Nordlicht OS\"")
        buildConfigField("String", "FK_URL", "\"${secret.getProperty("FK_URL", "")}\"")
        buildConfigField("String", "FK_CODE", "\"${secret.getProperty("FK_CODE", "")}\"")
        buildConfigField("String", "FK_ME", "\"${secret.getProperty("FK_ME", "")}\"")
    }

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
    testOptions.unitTests.isReturnDefaultValues = true
    testOptions.unitTests.isIncludeAndroidResources = true
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
    testImplementation("org.robolectric:robolectric:4.14.1")
}

// Robolectric bekommt sein Android-Abbild über Gradle (offline), statt es selbst zu laden
val robolectricDeps: Configuration by configurations.creating
dependencies {
    robolectricDeps("org.robolectric:android-all-instrumented:14-robolectric-10818077-i7")
    robolectricDeps("org.robolectric:android-all-instrumented:15-robolectric-12650502-i7")
}
val robolectricDir = layout.buildDirectory.dir("robolectric-deps")
val copyRobolectric by tasks.registering(Copy::class) {
    from(robolectricDeps)
    into(robolectricDir)
}
tasks.withType<Test>().configureEach {
    dependsOn(copyRobolectric)
    systemProperty("robolectric.offline", "true")
    systemProperty("robolectric.dependency.dir", robolectricDir.get().asFile.absolutePath)
}
