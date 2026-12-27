"""Complète le manifeste créé par Capacitor : vibration et Google TV (télécommande, sans écran tactile)."""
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
remplacer('</manifest>', '''    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
    <uses-feature android:name="android.software.leanback" android:required="false" />
</manifest>''')
open(p, 'w', encoding='utf-8').write(s)
