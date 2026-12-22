plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "de.ladeshow"
    compileSdk = 35

    defaultConfig {
        applicationId = "de.ladeshow"
        minSdk = 26
        targetSdk = 35
        versionCode = 14
        versionName = "5.2"
    }

    signingConfigs {
        create("release") {
            storeFile = file("../keystore/ladeshow.jks")
            storePassword = "ladeshow"
            keyAlias = "ladeshow"
            keyPassword = "ladeshow"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

// Vorschau-Bilder der Animation ohne Handy: gradle testDebugUnitTest -> app/build/vorschau/
android.testOptions.unitTests.isIncludeAndroidResources = true
dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.14.1")
}
android.testOptions.unitTests.all {
    it.systemProperty("robolectric.dependency.repo.url", "https://maven-central.storage-download.googleapis.com/maven2")
    it.maxHeapSize = "3g"
}
