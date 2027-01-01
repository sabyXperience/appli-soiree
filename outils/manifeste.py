"""Complète le manifeste créé par Capacitor : vibration, voix, mise à jour et Google TV (télécommande, sans écran tactile)."""
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
def remplacer(a, b):
    global s
    assert s.count(a) == 1, f'{a!r} trouvé {s.count(a)} fois'
    s = s.replace(a, b)
remplacer('<category android:name="android.intent.category.LAUNCHER" />',
          '<category android:name="android.intent.category.LAUNCHER" />\n                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />')
remplacer('<application', '<application\n        android:banner="@drawable/banniere"')
remplacer('</application>', '''    <receiver android:name=".MiseAJour$Retour" android:exported="false">
            <intent-filter><action android:name="android.intent.action.MY_PACKAGE_REPLACED" /></intent-filter>
        </receiver>
    </application>''')
remplacer('</manifest>', '''    <queries>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
    </queries>
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
    <uses-permission android:name="android.permission.UPDATE_PACKAGES_WITHOUT_USER_ACTION" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
    <uses-feature android:name="android.software.leanback" android:required="false" />
</manifest>''')
open(p, 'w', encoding='utf-8').write(s)
