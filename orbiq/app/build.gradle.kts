import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Zugang (Familienkalender-Code als Upload-Schlüssel) – liegt in secret.properties (nicht im Repository)
val secret = Properties().apply {
    val f = rootProject.file("secret.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "de.drehfoto"
    compileSdk = 35

    defaultConfig {
        applicationId = "de.drehfoto"
        minSdk = 26
        targetSdk = 35
        versionCode = 6
        versionName = "1.5"
        buildConfigField("String", "FK_URL", "\"${secret.getProperty("FK_URL", "")}\"")
        buildConfigField("String", "FK_CODE", "\"${secret.getProperty("FK_CODE", "")}\"")
    }

    signingConfigs {
        create("release") {
            storeFile = file("../keystore/drehfoto.jks")
            storePassword = "drehfoto"
            keyAlias = "drehfoto"
            keyPassword = "drehfoto"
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
}

dependencies {
    val camerax = "1.4.1"
    implementation("androidx.camera:camera-core:$camerax")
    implementation("androidx.camera:camera-camera2:$camerax")
    implementation("androidx.camera:camera-lifecycle:$camerax")
    implementation("androidx.camera:camera-video:$camerax")
    implementation("androidx.camera:camera-view:$camerax")
    implementation("androidx.activity:activity-ktx:1.9.3")
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
android.testOptions.unitTests.isReturnDefaultValues = true
tasks.withType<Test> {
    testLogging { showStandardStreams = true; events("passed", "failed") }
    systemProperty("robolectric.dependency.repo.url", "https://maven-central.storage-download.googleapis.com/maven2/")
    maxHeapSize = "3g"
    System.getProperty("orbiq.bilder")?.let { systemProperty("orbiq.bilder", it) }
    System.getProperty("orbiq.stativ")?.let { systemProperty("orbiq.stativ", it) }
    System.getProperty("orbiq.nachher")?.let { systemProperty("orbiq.nachher", it) }
    testLogging { showStandardStreams = true }
}

// Bildschirmfotos der Oberfläche (nur Test): ./gradlew testReleaseUnitTest --tests '*Screens*'
dependencies {
    testImplementation("org.robolectric:robolectric:4.14.1")
}
android.testOptions.unitTests.isIncludeAndroidResources = true
