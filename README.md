# Alerte Gel ❄️🌱

Une petite appli pour téléphone qui vous prévient à l'avance quand la température va passer sous 0 °C, pour rentrer les plantes à temps.

- Météo gratuite (Open-Meteo, sans compte ni clé).
- Rien à installer depuis un store pour l'appli elle-même : c'est une page web qui s'installe sur l'écran d'accueil.
- Pour être prévenu **même téléphone en poche et appli fermée**, on ajoute une vérification automatique (étape 3) qui envoie la notification par l'appli gratuite **ntfy**.

Tout est gratuit. Comptez environ 15 minutes en tout.

---

## Étape 1 : mettre l'appli en ligne (GitHub Pages)

Un téléphone ne peut installer l'appli que si elle est en ligne avec une adresse `https://`. GitHub l'héberge gratuitement.

1. Créez un compte sur <https://github.com> (si vous n'en avez pas).
2. En haut à droite, **+** → **New repository**. Nom : `alerte-gel`. Cochez **Public**. Cliquez **Create repository**.
3. Sur la page suivante, cliquez le lien **uploading an existing file**, puis glissez **tous les fichiers de ce dossier** (`index.html`, `gel.js`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `installer.html`, `verifier_gel.py`, `alerte-gel.yml`, `.nojekyll`, ce fichier). Cliquez **Commit changes**.
4. Allez dans **Settings** → **Pages**. Sous « Branch », choisissez **main** et **/ (root)**, puis **Save**.
5. Attendez une minute : votre appli est à l'adresse `https://VOTRE-PSEUDO.github.io/alerte-gel/`.

## Étape 2 : installer l'appli sur le téléphone

**Le plus simple : le QR code.** Sur l'ordinateur, ouvrez `https://VOTRE-PSEUDO.github.io/alerte-gel/installer.html` (ou touchez « 📲 Installer sur un téléphone » en bas de l'appli). Scannez le QR code avec l'appareil photo du téléphone, puis suivez les 3 petites étapes affichées. Pratique aussi pour l'installer sur le téléphone de quelqu'un d'autre.

Sans QR code :

**Android (Chrome)**
1. Ouvrez l'adresse ci-dessus dans Chrome.
2. Menu **⋮** → **Installer l'application** (ou **Ajouter à l'écran d'accueil**).
3. Ouvrez l'appli depuis son icône, choisissez votre lieu (📍 ou nom de la ville), puis **Activer les notifications**.

**iPhone (Safari, iOS 16.4 ou plus récent)**
1. Ouvrez l'adresse dans Safari.
2. Bouton **Partager** → **Sur l'écran d'accueil**.
3. Ouvrez l'appli **depuis l'icône** (pas depuis Safari), choisissez votre lieu, puis **Activer les notifications**.

L'appli affiche les minimales des 3 prochains jours et vous alerte si le gel arrive dans les 48 h (réglable).

> **Limite à connaître :** une appli web ne peut vérifier la météo que quand on l'ouvre. Sur Android, Chrome la relance parfois en arrière-plan, mais sans garantie ; sur iPhone, jamais. Pour une alerte fiable sans y penser, faites l'étape 3.

## Étape 3 : alertes automatiques (recommandé)

Deux fois par jour (7 h et 17 h), GitHub vérifie la météo pour vous et, s'il va geler dans les 36 h, vous envoie une notification sur le téléphone via ntfy.

1. **Sur le téléphone**, installez l'appli gratuite **ntfy** (Play Store ou App Store).
2. Dans ntfy, touchez **+** et abonnez-vous à un canal au nom inventé et difficile à deviner, par exemple `gel-jardin-7k3q9x`. Notez-le. (Toute personne qui connaît ce nom peut lire les messages : ne mettez rien de personnel dedans.)
3. Récupérez la latitude et la longitude de vos plantes : elles s'affichent dans Alerte Gel, rubrique Réglages, une fois le lieu choisi.
4. **Sur GitHub**, dans votre dépôt `alerte-gel` : **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Créez ces 3 secrets :
   - `LATITUDE` : par exemple `45.76`
   - `LONGITUDE` : par exemple `4.84`
   - `NTFY_TOPIC` : le nom de votre canal, par exemple `gel-jardin-7k3q9x`

   (Ce sont des « secrets » : ils restent invisibles même si le dépôt est public.)
5. Activez la vérification automatique : **Add file** → **Create new file**. Comme nom de fichier, tapez exactement `.github/workflows/alerte-gel.yml`. Collez dedans tout le contenu du fichier `alerte-gel.yml` de ce dossier, puis **Commit changes**.
6. Testez : onglet **Actions** → **Alerte gel** → **Run workflow**, cochez « Envoyer seulement une notification de test » → **Run workflow**. La notification arrive sur le téléphone en moins d'une minute.

C'est tout : ça tourne ensuite tout seul, tout l'hiver.

### Réglages facultatifs

Dans **Settings** → **Secrets and variables** → **Actions** → onglet **Variables** :
- `SEUIL` : température d'alerte (défaut `0`). **Conseil :** mettez `1` ou `2`. La météo donne la température à 2 m du sol ; au ras des plantes il peut geler alors qu'il fait encore +1 ou +2 °C à cette hauteur.
- `HEURES` : combien d'heures à l'avance regarder (défaut `36`).

Le même seuil se règle dans l'appli du téléphone.

---

## Essayer sur le PC avant de publier

Dans ce dossier, ouvrez un terminal et lancez :

```
python -m http.server 8000
```

puis ouvrez <http://localhost:8000> dans Chrome ou Edge.

Pour tester la vérification automatique sur le PC (PowerShell) :

```
$env:LATITUDE="45.76"; $env:LONGITUDE="4.84"; $env:NTFY_TOPIC="gel-jardin-7k3q9x"
python verifier_gel.py --test
python verifier_gel.py
```

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | L'appli (écran, réglages) |
| `installer.html` | Page avec le QR code pour installer l'appli sur un téléphone |
| `gel.js` | Lecture de la météo et détection du gel |
| `sw.js` | Fonctionnement hors ligne et vérification en arrière-plan |
| `manifest.webmanifest`, `icon-*.png` | Nom et icône de l'appli installée |
| `verifier_gel.py` | Vérification automatique qui envoie l'alerte ntfy |
| `alerte-gel.yml` | Programme la vérification à 7 h et 17 h sur GitHub |
