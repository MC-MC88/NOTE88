plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystorePath: String? = System.getenv("KEYSTORE_FILE")
val keystorePassword: String? = System.getenv("KEY_PASSWORD")?.trim()
val keystoreAlias: String = System.getenv("KEY_ALIAS")?.trim()?.takeIf { it.isNotEmpty() } ?: "note88"
val hasReleaseKey = !keystorePath.isNullOrEmpty() && File(keystorePath!!).exists() && !keystorePassword.isNullOrEmpty()

android {
    namespace = "com.mc88.note88"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.mc88.note88"
        minSdk = 26
        targetSdk = 34
        versionCode = 10000
        versionName = "1.0.0"
        resourceConfigurations += listOf("en", "fr", "ar")
    }

    signingConfigs {
        if (hasReleaseKey) {
            create("release") {
                storeFile = File(keystorePath!!)
                storeType = "pkcs12"
                storePassword = keystorePassword
                keyAlias = keystoreAlias
                keyPassword = keystorePassword
            }
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.activity:activity-ktx:1.8.2")
    implementation("androidx.webkit:webkit:1.9.0")
}
