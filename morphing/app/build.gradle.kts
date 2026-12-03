plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "de.morphing"
    compileSdk = 35

    defaultConfig {
        applicationId = "de.morphing"
        minSdk = 29
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
        // Nur Handy-Prozessoren – hält die APK klein
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") }
    }

    signingConfigs {
        create("release") {
            storeFile = file("../keystore/morphing.jks")
            storePassword = "morphing"
            keyAlias = "morphing"
            keyPassword = "morphing"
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

dependencies {
    // Gesichtserkennung direkt im Gerät (Modell steckt in der App, kein Internet nötig)
    implementation("com.google.mlkit:face-detection:16.1.7")
    testImplementation("junit:junit:4.13.2")
}
