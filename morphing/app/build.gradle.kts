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
        versionCode = 2
        versionName = "1.1"
        // Nur Handy-Prozessoren – hält die APK klein
        ndk {
            abiFilters += "arm64-v8a"
            if (project.hasProperty("emulator")) abiFilters += "x86_64" // nur zum Testen im Emulator
        }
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
    // Körperhaltung (Schultern, Arme, Hüfte …)
    implementation("com.google.mlkit:pose-detection:18.0.0-beta5")
    // Umriss des Motivs (Haare, Kopf, Tiere, Gegenstände) – lädt sein Modell über Google Play
    implementation("com.google.android.gms:play-services-mlkit-subject-segmentation:16.0.0-beta1")
    // Ersatz für Personen, falls das obere Modell (noch) nicht da ist – steckt in der App
    implementation("com.google.mlkit:segmentation-selfie:16.0.0-beta6")
    testImplementation("junit:junit:4.13.2")
}
