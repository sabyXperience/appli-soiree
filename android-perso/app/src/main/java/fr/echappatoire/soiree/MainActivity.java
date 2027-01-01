package fr.echappatoire.soiree;

import android.graphics.Color;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(MiseAJour.class);
        registerPlugin(Voix.class);
        registerPlugin(Souvenir.class);
        super.onCreate(savedInstanceState);
        // Barres du téléphone en clair sur fond sombre.
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        // Retour arrière : l'appli demande confirmation. Si elle répond non, on ferme vraiment.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("window.retourArriere ? window.retourArriere() : false", r -> {
                    if (!"true".equals(r)) finish();
                });
            }
        });
        // L'écran reste allumé : si le téléphone de l'hôte s'endort, la partie s'arrête.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
