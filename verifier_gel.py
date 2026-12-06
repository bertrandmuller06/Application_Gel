"""Vérifie les prévisions Open-Meteo et envoie une notification ntfy s'il va geler.

Réglages (variables d'environnement) :
  LATITUDE, LONGITUDE  position des plantes (ex. 45.76 et 4.84)
  NTFY_TOPIC           nom du canal ntfy auquel le téléphone est abonné
  SEUIL                température d'alerte en °C (défaut 0)
  HEURES               combien d'heures à l'avance regarder (défaut 36)
  ICONE_URL            image affichée dans la notification (défaut : icône de l'appli
                       publiée sur GitHub Pages, déduite du nom du dépôt)

Usage : python verifier_gel.py          -> vérifie et alerte si besoin
        python verifier_gel.py --test   -> envoie une notification de test
"""
import json
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]


def lire_json(url):
    with urllib.request.urlopen(url, timeout=30) as rep:
        return json.load(rep)


def quand(heure, aujourdhui):
    ecart = (heure.date() - aujourdhui).days
    h = heure.hour
    if ecart == 0:
        jour = "ce soir" if h >= 18 else ("cette nuit" if h < 6 else "aujourd'hui")
    elif ecart == 1:
        jour = "cette nuit" if h < 6 else "demain"
    elif ecart == 2:
        jour = "après-demain"
    else:
        jour = JOURS[heure.weekday()] + " " + str(heure.day)
    return f"{jour} vers {h} h"


def degres(t):
    return f"{t:.1f}".replace(".", ",") + " °C"


def analyser(data, seuil, heures):
    decalage = timedelta(seconds=data["utc_offset_seconds"])
    maintenant_local = datetime.now(timezone.utc).replace(tzinfo=None) + decalage
    debut = maintenant_local - timedelta(hours=1)
    fin = maintenant_local + timedelta(hours=heures)
    premier = mini = None
    for t, temp in zip(data["hourly"]["time"], data["hourly"]["temperature_2m"]):
        heure = datetime.fromisoformat(t)
        if temp is None or not (debut <= heure <= fin):
            continue
        if mini is None or temp < mini[0]:
            mini = (temp, heure)
        if premier is None and temp < seuil:
            premier = (temp, heure)
    return premier, mini, maintenant_local.date()


def url_icone():
    """Adresse publique de l'icône (ntfy la télécharge, elle doit donc être en ligne)."""
    url = os.environ.get("ICONE_URL", "").strip()
    if url:
        return url
    depot = os.environ.get("GITHUB_REPOSITORY", "")  # ex. "proprietaire/Application_Gel"
    if "/" in depot:
        proprio, nom = depot.split("/", 1)
        return f"https://{proprio.lower()}.github.io/{nom}/icon-192.png"
    return ""


def envoyer(topic, titre, message, priorite=4):
    donnees = {
        "topic": topic, "title": titre, "message": message,
        "tags": ["snowflake", "seedling"], "priority": priorite,
    }
    icone = url_icone()
    if icone:
        donnees["icon"] = icone
    corps = json.dumps(donnees).encode("utf-8")
    req = urllib.request.Request("https://ntfy.sh/", data=corps,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as rep:
        rep.read()


def main():
    topic = os.environ.get("NTFY_TOPIC", "").strip()
    if not topic:
        sys.exit("NTFY_TOPIC manquant : indiquez le nom de votre canal ntfy.")

    if "--test" in sys.argv:
        envoyer(topic, "Test Alerte Gel", "Les alertes automatiques fonctionnent.", 3)
        print("Notification de test envoyée.")
        return

    lat = float(os.environ["LATITUDE"].replace(",", "."))
    lon = float(os.environ["LONGITUDE"].replace(",", "."))
    seuil = float(os.environ.get("SEUIL") or 0)
    heures = int(os.environ.get("HEURES") or 36)

    data = lire_json(
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}&hourly=temperature_2m&timezone=auto&forecast_days=3"
    )
    premier, mini, aujourdhui = analyser(data, seuil, heures)

    if mini:
        print(f"Minimum prévu sur {heures} h : {degres(mini[0])} ({quand(mini[1], aujourdhui)}).")
    if not premier:
        print("Pas de gel prévu : aucune notification.")
        return

    sous = "zéro" if seuil == 0 else degres(seuil)
    message = (f"Passage sous {sous} {quand(premier[1], aujourdhui)}. "
               f"Minimum prévu : {degres(mini[0])} {quand(mini[1], aujourdhui)}. "
               "Pensez à rentrer les plantes !")
    envoyer(topic, "Brrr ! Rentrez les plantes", message)
    print("Alerte envoyée : " + message)


if __name__ == "__main__":
    main()
