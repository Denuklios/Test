package de.ladeshow;

import android.content.Context;
import android.graphics.SurfaceTexture;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLSurface;
import android.opengl.GLES20;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.view.TextureView;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.nio.charset.StandardCharsets;

/**
 * Die bewegten Motive: Jedes Bild wird auf der Grafikkarte neu berechnet (assets/shaders/s{Stil}.glsl).
 * Läuft in einem eigenen Faden mit höchstens 30 Bildern pro Sekunde; wird das Handy zu langsam,
 * rechnet es mit kleinerer Auflösung weiter.
 */
public class ShaderView extends TextureView implements TextureView.SurfaceTextureListener {

    public interface ErrorListener { void onError(String text); }

    private static final int[] WIDTHS = {720, 600, 480, 390, 320};
    private static final long FRAME_MS = 33;

    public ErrorListener errorListener;

    // vom Oberflächen-Faden gesetzt, vom Zeichen-Faden gelesen
    private volatile int style = 0;
    private volatile float target = 0.5f;
    private volatile boolean connected = true;
    private volatile long startAt;
    private volatile int color1 = 0xFF2EF59A, color2 = 0xFF22C8EE;
    private volatile boolean running = false;

    private HandlerThread thread;
    private Handler handler;
    private SurfaceTexture surface;
    private int viewW, viewH, sizeIndex = 1, slow = 0;
    private boolean sizeChanged = true;

    private EGLDisplay display = EGL14.EGL_NO_DISPLAY;
    private EGLContext context = EGL14.EGL_NO_CONTEXT;
    private EGLSurface eglSurface = EGL14.EGL_NO_SURFACE;
    private int program = 0, programStyle = -1, bufW, bufH;
    private int uRes, uT, uLvl, uOff, uC1, uC2;
    private float shownLevel = 0f;

    public ShaderView(Context ctx) {
        super(ctx);
        setSurfaceTextureListener(this);
    }

    public void start(int style, int level, boolean connected) {
        this.style = style;
        this.target = Math.max(0f, Math.min(1f, level / 100f));
        this.connected = connected;
        this.startAt = SystemClock.uptimeMillis();
        this.running = true;
        if (handler != null) handler.post(() -> { shownLevel = connected ? 0f : target; });
        schedule();
    }

    public void setLevel(int level) { target = Math.max(0f, Math.min(1f, level / 100f)); }

    public void setColors(int c1, int c2) { color1 = c1; color2 = c2; }

    public void stop() {
        running = false;
        if (handler != null) handler.removeCallbacks(frame);
    }

    private void schedule() {
        if (handler == null || !running) return;
        handler.removeCallbacks(frame);
        handler.post(frame);
    }

    @Override
    public void onSurfaceTextureAvailable(SurfaceTexture s, int w, int h) {
        surface = s; viewW = w; viewH = h; sizeChanged = true;
        thread = new HandlerThread("motiv");
        thread.start();
        handler = new Handler(thread.getLooper());
        shownLevel = connected ? 0f : target;
        schedule();
    }

    @Override
    public void onSurfaceTextureSizeChanged(SurfaceTexture s, int w, int h) {
        viewW = w; viewH = h; sizeChanged = true;
    }

    @Override
    public boolean onSurfaceTextureDestroyed(SurfaceTexture s) {
        if (handler != null) {
            handler.removeCallbacksAndMessages(null);
            handler.post(() -> { release(); s.release(); });
            thread.quitSafely();
            handler = null;
            return false;   // wird im Zeichen-Faden freigegeben
        }
        return true;
    }

    @Override
    public void onSurfaceTextureUpdated(SurfaceTexture s) { }

    private final Runnable frame = new Runnable() {
        @Override
        public void run() {
            if (!running) return;
            long begin = SystemClock.uptimeMillis();
            try {
                draw(begin);
            } catch (Exception e) {
                running = false;
                String text = e.getMessage();
                post(() -> { if (errorListener != null) errorListener.onError(text); });
                return;
            }
            long used = SystemClock.uptimeMillis() - begin;
            // dreimal hintereinander zu langsam: eine Stufe gröber rechnen
            slow = used > 45 ? slow + 1 : 0;
            if (slow >= 3 && sizeIndex < WIDTHS.length - 1) { sizeIndex++; sizeChanged = true; slow = 0; }
            Handler h = handler;
            if (h != null && running) h.postDelayed(this, Math.max(1, FRAME_MS - used));
        }
    };

    private void draw(long now) throws IOException {
        if (display == EGL14.EGL_NO_DISPLAY) initEgl();
        if (sizeChanged || eglSurface == EGL14.EGL_NO_SURFACE) resize();
        if (programStyle != style) load(style);

        float time = (now - startAt) / 1000f;
        // Das Motiv wächst beim Anstecken sichtbar von klein auf den echten Akkustand
        float goal = connected ? target * Math.min(1f, Math.max(0f, (time - 0.2f) / AnimView.Companion.rise(style))) : target;
        shownLevel += (goal - shownLevel) * 0.25f;
        float off = connected ? 0f : Math.min(1f, Math.max(0f, (time - 0.2f) / 1.8f));

        GLES20.glViewport(0, 0, bufW, bufH);
        GLES20.glUniform2f(uRes, bufW, bufH);
        GLES20.glUniform1f(uT, 3f + time);
        GLES20.glUniform1f(uLvl, shownLevel);
        GLES20.glUniform1f(uOff, off);
        color(uC1, color1);
        color(uC2, color2);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, 3);
        EGL14.eglSwapBuffers(display, eglSurface);
    }

    private static void color(int uniform, int c) {
        GLES20.glUniform3f(uniform, ((c >> 16) & 255) / 255f, ((c >> 8) & 255) / 255f, (c & 255) / 255f);
    }

    private EGLConfig config;

    private void initEgl() {
        display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
        int[] v = new int[2];
        if (!EGL14.eglInitialize(display, v, 0, v, 1)) throw new IllegalStateException("Grafik startet nicht (EGL)");
        EGLConfig[] cfg = new EGLConfig[1];
        int[] n = new int[1];
        int[] want = {EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8,
                EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, EGL14.EGL_NONE};
        if (!EGL14.eglChooseConfig(display, want, 0, cfg, 0, 1, n, 0) || n[0] == 0)
            throw new IllegalStateException("Grafik startet nicht (Konfiguration)");
        config = cfg[0];
        context = EGL14.eglCreateContext(display, config, EGL14.EGL_NO_CONTEXT,
                new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE}, 0);
    }

    private void resize() {
        sizeChanged = false;
        bufW = Math.max(1, Math.min(viewW, WIDTHS[sizeIndex]));
        bufH = Math.max(1, Math.round(bufW * (float) viewH / Math.max(1, viewW)));
        if (eglSurface != EGL14.EGL_NO_SURFACE) {
            EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
            EGL14.eglDestroySurface(display, eglSurface);
        }
        surface.setDefaultBufferSize(bufW, bufH);
        eglSurface = EGL14.eglCreateWindowSurface(display, config, surface, new int[]{EGL14.EGL_NONE}, 0);
        if (eglSurface == EGL14.EGL_NO_SURFACE || !EGL14.eglMakeCurrent(display, eglSurface, eglSurface, context))
            throw new IllegalStateException("Grafik startet nicht (Fläche)");
    }

    private String asset(String name) throws IOException {
        try (InputStream in = getContext().getAssets().open("shaders/" + name + ".glsl")) {
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private void load(int s) throws IOException {
        String src = asset("common") + "\n" + asset("s" + s) + "\n" + asset("main");
        int vs = compile(GLES20.GL_VERTEX_SHADER, "attribute vec2 a; void main(){gl_Position=vec4(a,0.0,1.0);}");
        int fs = compile(GLES20.GL_FRAGMENT_SHADER, src);
        int p = GLES20.glCreateProgram();
        GLES20.glAttachShader(p, vs);
        GLES20.glAttachShader(p, fs);
        GLES20.glBindAttribLocation(p, 0, "a");
        GLES20.glLinkProgram(p);
        int[] ok = new int[1];
        GLES20.glGetProgramiv(p, GLES20.GL_LINK_STATUS, ok, 0);
        if (ok[0] == 0) throw new IllegalStateException("Motiv " + s + ": " + GLES20.glGetProgramInfoLog(p));
        GLES20.glDeleteShader(vs);
        GLES20.glDeleteShader(fs);
        if (program != 0) GLES20.glDeleteProgram(program);
        program = p;
        programStyle = s;
        GLES20.glUseProgram(p);
        FloatBuffer tri = ByteBuffer.allocateDirect(24).order(ByteOrder.nativeOrder()).asFloatBuffer();
        tri.put(new float[]{-1, -1, 3, -1, -1, 3}).position(0);
        GLES20.glEnableVertexAttribArray(0);
        GLES20.glVertexAttribPointer(0, 2, GLES20.GL_FLOAT, false, 0, tri);
        triangle = tri;
        uRes = GLES20.glGetUniformLocation(p, "res");
        uT = GLES20.glGetUniformLocation(p, "t");
        uLvl = GLES20.glGetUniformLocation(p, "lvl");
        uOff = GLES20.glGetUniformLocation(p, "off");
        uC1 = GLES20.glGetUniformLocation(p, "c1");
        uC2 = GLES20.glGetUniformLocation(p, "c2");
    }

    /** festgehalten, solange OpenGL darauf zeigt */
    @SuppressWarnings("unused")
    private FloatBuffer triangle;

    private int compile(int type, String src) {
        int sh = GLES20.glCreateShader(type);
        GLES20.glShaderSource(sh, src);
        GLES20.glCompileShader(sh);
        int[] ok = new int[1];
        GLES20.glGetShaderiv(sh, GLES20.GL_COMPILE_STATUS, ok, 0);
        if (ok[0] == 0) throw new IllegalStateException("Motiv " + style + ": " + GLES20.glGetShaderInfoLog(sh));
        return sh;
    }

    private void release() {
        if (display == EGL14.EGL_NO_DISPLAY) return;
        EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
        if (eglSurface != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(display, eglSurface);
        if (context != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, context);
        eglSurface = EGL14.EGL_NO_SURFACE;
        context = EGL14.EGL_NO_CONTEXT;
        display = EGL14.EGL_NO_DISPLAY;
        program = 0;
        programStyle = -1;
    }
}
