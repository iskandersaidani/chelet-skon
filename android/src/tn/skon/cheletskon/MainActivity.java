package tn.skon.cheletskon;

import android.app.Activity;
import android.os.Bundle;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;

/**
 * Chelet Skon — Le Dessinateur intrus.
 * L'application démarre le mini-serveur du jeu (port 8765) puis affiche
 * le jeu dans une WebView. Les amis, connectés au point d'accès Wi-Fi
 * du téléphone, ouvrent l'adresse du téléphone dans leur navigateur.
 * Le mode « un seul appareil » fonctionne entièrement hors ligne.
 */
public class MainActivity extends Activity {

    private static GameServer server;
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Garder l'écran éveillé pendant la partie (le serveur vit ici).
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        startServerOnce();

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // Zoom autorisé (accessibilité, audit) : pincement, sans boutons.
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        webView.setWebViewClient(new WebViewClient());
        // Sans WebChromeClient, alert()/confirm() du jeu restent invisibles.
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new Bridge(), "CheletSkon");
        setContentView(webView);
        webView.loadUrl("http://127.0.0.1:" + GameServer.PORT + "/");
    }

    private void startServerOnce() {
        if (server != null) return;
        try {
            byte[] index = readAsset("index.html");
            byte[] solo = readAsset("solo-engine.js");
            byte[] qr = readAsset("qr.js");
            byte[] logo = readAsset("logo.webp");
            byte[] homeHero = readAsset("home-hero.webp");
            server = new GameServer(index, solo, qr, logo, homeHero);
            server.start(GameServer.PORT);
        } catch (Exception e) {
            // Si le port est déjà pris (application relancée), on réessaie
            // au prochain démarrage ; la WebView affichera l'erreur.
            server = null;
        }
    }

    private byte[] readAsset(String name) throws Exception {
        InputStream in = getAssets().open(name);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
        in.close();
        return out.toByteArray();
    }

    /**
     * Pont minimal pour le menu du jeu : Quitter ferme vraiment
     * l'application ; enregistrer/partager le dessin final en PNG,
     * hors ligne, dans la galerie (Pictures/CheletSkon).
     */
    public class Bridge {
        @JavascriptInterface
        public void quitApp() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (server != null) {
                        server.stop();
                        server = null;
                    }
                    finishAndRemoveTask();
                }
            });
        }

        private Uri writePng(String base64, String fileName) throws Exception {
            byte[] png = Base64.decode(base64, Base64.DEFAULT);
            String name = (fileName == null || fileName.trim().isEmpty())
                    ? "chelet-skon-dessin.png" : fileName.trim();
            if (!name.toLowerCase().endsWith(".png")) name += ".png";
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                values.put(MediaStore.Images.Media.RELATIVE_PATH,
                        Environment.DIRECTORY_PICTURES + "/CheletSkon");
                Uri uri = getContentResolver().insert(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                if (uri == null) throw new Exception("galerie indisponible");
                OutputStream out = getContentResolver().openOutputStream(uri);
                if (out == null) throw new Exception("galerie indisponible");
                out.write(png);
                out.close();
                return uri;
            }
            File dir = new File(getExternalFilesDir(
                    Environment.DIRECTORY_PICTURES), "CheletSkon");
            if (!dir.exists()) dir.mkdirs();
            File file = new File(dir, name);
            FileOutputStream out = new FileOutputStream(file);
            out.write(png);
            out.close();
            return Uri.fromFile(file);
        }

        /**
         * Ouvre l'application e-mail du téléphone vers skon, objet
         * pré-rempli. Aucune donnée n'est envoyée automatiquement :
         * l'utilisateur écrit et envoie lui-même.
         */
        @JavascriptInterface
        public String openEmail(final String subject, final String body) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent intent = new Intent(Intent.ACTION_SENDTO);
                    intent.setData(Uri.parse("mailto:919kander@gmail.com"));
                    intent.putExtra(Intent.EXTRA_SUBJECT,
                            subject == null ? "Chelet Skon — aide" : subject);
                    intent.putExtra(Intent.EXTRA_TEXT, body == null ? "" : body);
                    try {
                        startActivity(Intent.createChooser(intent, "Écrire à skon"));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this,
                                "Écris à 919kander@gmail.com",
                                Toast.LENGTH_LONG).show();
                    }
                }
            });
            return "Choisis ton application e-mail.";
        }

        /** Enregistre le dessin dans la galerie. Retourne un message. */
        @JavascriptInterface
        public String saveImage(String base64, String fileName) {
            try {
                writePng(base64, fileName);
                return "Dessin enregistré dans la galerie, dossier Pictures/CheletSkon.";
            } catch (Exception e) {
                return "Impossible d'enregistrer le dessin sur ce téléphone.";
            }
        }

        /** Enregistre puis ouvre le partage Android (WhatsApp, etc.). */
        @JavascriptInterface
        public String shareImage(final String base64, final String fileName) {
            try {
                final Uri uri = writePng(base64, fileName);
                runOnUiThread(new Runnable() {
                    @Override public void run() {
                        Intent intent = new Intent(Intent.ACTION_SEND);
                        intent.setType("image/png");
                        intent.putExtra(Intent.EXTRA_STREAM, uri);
                        intent.putExtra(Intent.EXTRA_TEXT,
                                "Notre dessin Chelet Skon, le Dessinateur intrus.");
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        try {
                            startActivity(Intent.createChooser(
                                    intent, "Partager le dessin"));
                        } catch (Exception e) {
                            Toast.makeText(MainActivity.this,
                                    "Dessin enregistré dans la galerie.",
                                    Toast.LENGTH_LONG).show();
                        }
                    }
                });
                return "Dessin enregistré, choisis où le partager.";
            } catch (Exception e) {
                return "Impossible de partager le dessin sur ce téléphone.";
            }
        }
    }

    @Override
    public void onBackPressed() {
        // Ne pas tuer le serveur : on met l'application en arrière-plan.
        moveTaskToBack(true);
    }
}
