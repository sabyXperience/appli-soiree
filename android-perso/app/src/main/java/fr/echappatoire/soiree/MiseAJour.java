package fr.echappatoire.soiree;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Télécharge la dernière version et la confie à Android, qui l'installe par-dessus celle-ci.
 * L'adresse est écrite ici, et Android refuse tout APK qui n'est pas signé avec la même clé.
 * Étapes envoyées à la page : { etape: "charge", n: 0 à 100 }, "installe", "annule" ou "echec".
 */
@CapacitorPlugin(name = "MiseAJour")
public class MiseAJour extends Plugin {

    private static final AtomicBoolean enCours = new AtomicBoolean();
    private static WeakReference<MiseAJour> page = new WeakReference<>(null);

    @Override
    public void load() {
        page = new WeakReference<>(this);
    }

    /** Ferme l'appli, à la demande de la page d'accueil. */
    @PluginMethod
    public void quitter(PluginCall appel) {
        appel.resolve();
        getActivity().runOnUiThread(() -> getActivity().finish());
    }

    @PluginMethod
    public void installer(PluginCall appel) {
        appel.resolve();
        if (!enCours.compareAndSet(false, true)) return;
        Context contexte = getContext().getApplicationContext();
        new Thread(() -> {
            try {
                telecharger(contexte);
            } catch (Exception e) {
                dire("echec", 0);
            } finally {
                enCours.set(false); // si la question d'Android est ignorée, on peut recommencer
            }
        }).start();
    }

    static void dire(String etape, int n) {
        MiseAJour p = page.get();
        if (p != null) p.notifyListeners("etape", new JSObject().put("etape", etape).put("n", n));
    }

    private static void telecharger(Context contexte) throws IOException {
        HttpURLConnection lien = (HttpURLConnection) new URL(contexte.getString(R.string.adresse_apk)).openConnection();
        lien.setConnectTimeout(10000);
        lien.setReadTimeout(30000);
        PackageInstaller installeur = contexte.getPackageManager().getPackageInstaller();
        int id = -1;
        try {
            if (lien.getResponseCode() != 200) throw new IOException("Réponse " + lien.getResponseCode());
            long total = lien.getContentLengthLong(), lus = 0;
            PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            p.setAppPackageName(contexte.getPackageName());
            // Android 12 et plus : une appli déjà autorisée se met à jour sans redemander.
            if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
            id = installeur.createSession(p);
            try (PackageInstaller.Session s = installeur.openSession(id)) {
                try (InputStream entree = lien.getInputStream(); OutputStream sortie = s.openWrite("echappatoire.apk", 0, total > 0 ? total : -1)) {
                    byte[] bloc = new byte[65536];
                    int dit = -1;
                    for (int n; (n = entree.read(bloc)) >= 0; ) {
                        sortie.write(bloc, 0, n);
                        lus += n;
                        int part = total > 0 ? (int) (lus * 100 / total) : 0;
                        if (part != dit) dire("charge", dit = part);
                    }
                    if (total > 0 && lus != total) throw new IOException("Téléchargement coupé");
                    s.fsync(sortie);
                }
                dire("installe", 100);
                int drapeaux = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                s.commit(PendingIntent.getBroadcast(contexte, 0, new Intent(contexte, Retour.class), drapeaux).getIntentSender());
            }
        } catch (IOException | RuntimeException e) {
            if (id >= 0) try { installeur.abandonSession(id); } catch (RuntimeException deja) { /* déjà fermée */ }
            throw e;
        } finally {
            lien.disconnect();
        }
    }

    /** Suit l'installation : montre la question d'Android s'il en pose une, puis rouvre l'appli à jour. */
    public static class Retour extends BroadcastReceiver {

        @Override
        public void onReceive(Context contexte, Intent recu) {
            if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(recu.getAction())) {
                // Android récent empêche parfois une appli de s'ouvrir seule : on la rouvre alors à la main.
                try {
                    Intent ouvrir = new Intent(contexte, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    contexte.startActivity(ouvrir);
                } catch (RuntimeException e) { /* tant pis */ }
                return;
            }
            int etat = recu.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (etat == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent question = recu.getParcelableExtra(Intent.EXTRA_INTENT);
                if (question != null) contexte.startActivity(question.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                return;
            }
            if (etat != PackageInstaller.STATUS_SUCCESS) dire(etat == PackageInstaller.STATUS_FAILURE_ABORTED ? "annule" : "echec", 0);
        }
    }
}
