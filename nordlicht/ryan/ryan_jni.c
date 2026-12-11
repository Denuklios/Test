// JNI-Brücke: Kotlin (de.nordlicht.os.Ryan) <-> qwentts.cpp
#include <jni.h>
#include <stdlib.h>
#include <android/log.h>
#include "qwen.h"

static void logcb(enum qt_log_level l, const char *m, void *u) {
    (void) u;
    if (l >= QT_LOG_INFO) __android_log_print(l >= QT_LOG_ERROR ? ANDROID_LOG_ERROR : ANDROID_LOG_INFO, "Ryan", "%s", m);
}

JNIEXPORT jlong JNICALL Java_de_nordlicht_os_Ryan_nInit(JNIEnv *env, jclass c, jstring talker, jstring codec) {
    (void) c;
    qt_log_set(logcb, NULL);
    struct qt_init_params p;
    qt_init_default_params(&p);
    const char *t = (*env)->GetStringUTFChars(env, talker, NULL);
    const char *k = (*env)->GetStringUTFChars(env, codec, NULL);
    p.talker_path = t; p.codec_path = k;
    struct qt_context *q = qt_init(&p);
    (*env)->ReleaseStringUTFChars(env, talker, t);
    (*env)->ReleaseStringUTFChars(env, codec, k);
    return (jlong) (intptr_t) q;
}

JNIEXPORT void JNICALL Java_de_nordlicht_os_Ryan_nFree(JNIEnv *env, jclass c, jlong h) {
    (void) env; (void) c;
    if (h) qt_free((struct qt_context *) (intptr_t) h);
}

JNIEXPORT jstring JNICALL Java_de_nordlicht_os_Ryan_nError(JNIEnv *env, jclass c) {
    (void) c;
    const char *e = qt_last_error();
    return (*env)->NewStringUTF(env, e ? e : "");
}

static volatile int cancel_flag = 0;
static bool cancel_cb(void *u) { (void) u; return cancel_flag != 0; }

JNIEXPORT void JNICALL Java_de_nordlicht_os_Ryan_nCancel(JNIEnv *env, jclass c) { (void) env; (void) c; cancel_flag = 1; }

// Satz -> 24-kHz-Mono-Samples (float). null bei Fehler/Abbruch.
JNIEXPORT jfloatArray JNICALL Java_de_nordlicht_os_Ryan_nSynth(JNIEnv *env, jclass c, jlong h, jstring text, jstring speaker, jstring lang, jlong seed) {
    (void) c;
    if (!h) return NULL;
    cancel_flag = 0;
    struct qt_tts_params p;
    qt_tts_default_params(&p);
    const char *t = (*env)->GetStringUTFChars(env, text, NULL);
    const char *s = (*env)->GetStringUTFChars(env, speaker, NULL);
    const char *l = (*env)->GetStringUTFChars(env, lang, NULL);
    p.text = t; p.speaker = s; p.lang = l; p.seed = seed;
    p.cancel = cancel_cb;
    struct qt_audio a = {0};
    enum qt_status st = qt_synthesize((struct qt_context *) (intptr_t) h, &p, &a);
    (*env)->ReleaseStringUTFChars(env, text, t);
    (*env)->ReleaseStringUTFChars(env, speaker, s);
    (*env)->ReleaseStringUTFChars(env, lang, l);
    if (st != QT_STATUS_OK || !a.samples) { qt_audio_free(&a); return NULL; }
    jfloatArray out = (*env)->NewFloatArray(env, a.n_samples);
    if (out) (*env)->SetFloatArrayRegion(env, out, 0, a.n_samples, a.samples);
    qt_audio_free(&a);
    return out;
}
