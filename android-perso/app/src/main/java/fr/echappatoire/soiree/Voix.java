package fr.echappatoire.soiree;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/**
 * Lit un texte à voix haute avec la voix de l'appareil : la page web d'une appli Android n'en a pas.
 * dire({ texte, langue, debit }) répond { ok } quand la lecture est finie, coupée ou impossible.
 */
@CapacitorPlugin(name = "Voix")
public class Voix extends Plugin {

    private TextToSpeech moteur;
    private boolean pret;
    private boolean casse;
    private PluginCall enCours;
    private int numero;

    @PluginMethod
    public synchronized void dire(PluginCall appel) {
        finir(false); // un nouveau texte remplace celui qui se lit
        enCours = appel;
        numero++;
        if (casse) {
            finir(false);
        } else if (moteur == null) {
            moteur = new TextToSpeech(getContext().getApplicationContext(), this::demarre);
        } else if (pret) {
            lire();
        }
    }

    @PluginMethod
    public synchronized void taire(PluginCall appel) {
        if (moteur != null && pret) moteur.stop();
        finir(false);
        appel.resolve();
    }

    private synchronized void demarre(int etat) {
        if (etat != TextToSpeech.SUCCESS || moteur == null) {
            casse = true;
            finir(false);
            return;
        }
        pret = true;
        moteur.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) {}

            @Override
            public void onDone(String id) {
                terminee(id, true);
            }

            @Override
            public void onError(String id) {
                terminee(id, false);
            }
        });
        if (enCours != null) lire();
    }

    private void lire() {
        String texte = enCours.getString("texte", "");
        String langue = enCours.getString("langue", "fr");
        Locale voix = "pt".equals(langue) ? new Locale("pt", "PT") : "es".equals(langue) ? new Locale("es", "ES") : new Locale(langue);
        if (texte == null || texte.isEmpty() || moteur.setLanguage(voix) < TextToSpeech.LANG_AVAILABLE) {
            finir(false);
            return;
        }
        moteur.setSpeechRate((float) enCours.getData().optDouble("debit", 1));
        if (moteur.speak(texte, TextToSpeech.QUEUE_FLUSH, new Bundle(), String.valueOf(numero)) != TextToSpeech.SUCCESS) finir(false);
    }

    private synchronized void terminee(String id, boolean ok) {
        if (String.valueOf(numero).equals(id)) finir(ok);
    }

    private void finir(boolean ok) {
        PluginCall appel = enCours;
        enCours = null;
        if (appel != null) appel.resolve(new JSObject().put("ok", ok));
    }

    /** L'appli passe derrière une autre : elle se tait. */
    @Override
    protected synchronized void handleOnPause() {
        if (moteur != null && pret) moteur.stop();
        finir(false);
    }

    @Override
    protected synchronized void handleOnDestroy() {
        if (moteur != null) moteur.shutdown();
        moteur = null;
        pret = false;
    }
}
