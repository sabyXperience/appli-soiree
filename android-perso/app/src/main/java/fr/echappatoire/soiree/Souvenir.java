package fr.echappatoire.soiree;

import android.net.Uri;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * Pose la photo souvenir dans le dossier temporaire de l'appli, d'où le menu de partage d'Android peut la lire.
 * ecrire({ donnees }) reçoit un JPEG en base64 et répond { uri }. La photo suivante remplace la précédente.
 */
@CapacitorPlugin(name = "Souvenir")
public class Souvenir extends Plugin {

    @PluginMethod
    public void ecrire(PluginCall appel) {
        String donnees = appel.getString("donnees", "");
        if (donnees == null || donnees.isEmpty()) {
            appel.reject("vide");
            return;
        }
        File image = new File(getContext().getCacheDir(), "echappatoire.jpg");
        try (FileOutputStream sortie = new FileOutputStream(image)) {
            sortie.write(Base64.decode(donnees, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            appel.reject("écriture impossible");
            return;
        }
        appel.resolve(new JSObject().put("uri", Uri.fromFile(image).toString()));
    }
}
