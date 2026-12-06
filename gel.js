// Logique partagée entre la page (index.html) et le service worker (sw.js).
// Météo : Open-Meteo (gratuit, sans clé, sans compte).

const GEL = {
  CACHE_CONFIG: 'alerte-gel-config',
  CLE_CONFIG: './__config.json',

  // ---------- Réglages (stockés dans le téléphone) ----------
  async lireConfig() {
    const cache = await caches.open(GEL.CACHE_CONFIG);
    const rep = await cache.match(GEL.CLE_CONFIG);
    const defaut = { lat: null, lon: null, lieu: '', seuil: 0, heures: 48, dernierAvis: '' };
    return rep ? Object.assign(defaut, await rep.json()) : defaut;
  },

  async ecrireConfig(cfg) {
    const cache = await caches.open(GEL.CACHE_CONFIG);
    await cache.put(GEL.CLE_CONFIG, new Response(JSON.stringify(cfg), {
      headers: { 'Content-Type': 'application/json' }
    }));
  },

  // ---------- Prévisions ----------
  async lirePrevisions(lat, lon) {
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${lat}&longitude=${lon}`
      + '&hourly=temperature_2m'
      + '&daily=temperature_2m_min,temperature_2m_max'
      + '&timezone=auto&forecast_days=3';
    const rep = await fetch(url, { cache: 'no-store' });
    if (!rep.ok) throw new Error('Service météo indisponible (' + rep.status + ')');
    return rep.json();
  },

  // Cherche, dans les `heures` à venir, la 1re heure sous le seuil et l'heure la plus froide.
  analyser(data, seuil, heures) {
    const maintenant = Date.now();
    const decalage = data.utc_offset_seconds * 1000;
    let premier = null;
    let min = null;
    data.hourly.time.forEach((t, i) => {
      const instant = Date.parse(t + ':00Z') - decalage; // heure locale du lieu -> instant réel
      if (instant < maintenant - 3600e3 || instant > maintenant + heures * 3600e3) return;
      const temp = data.hourly.temperature_2m[i];
      if (temp === null || temp === undefined) return;
      if (!min || temp < min.temp) min = { temp, heure: t };
      if (!premier && temp < seuil) premier = { temp, heure: t };
    });
    const aujourdhui = new Date(maintenant + decalage).toISOString().slice(0, 10);
    return { gel: !!premier, premier, min, aujourdhui };
  },

  // "2026-11-30T06:00" -> "demain vers 6 h"
  quand(heureLocale, aujourdhui) {
    const jour = heureLocale.slice(0, 10);
    const h = parseInt(heureLocale.slice(11, 13), 10);
    const ecart = Math.round((Date.parse(jour) - Date.parse(aujourdhui)) / 86400e3);
    let nomJour;
    if (ecart === 0) nomJour = h >= 18 ? 'ce soir' : (h < 6 ? 'cette nuit' : "aujourd'hui");
    else if (ecart === 1) nomJour = h < 6 ? 'cette nuit' : 'demain';
    else if (ecart === 2) nomJour = 'après-demain';
    else nomJour = 'le ' + new Date(jour).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
    return `${nomJour} vers ${h} h`;
  },

  degres(t) {
    return t.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' °C';
  },

  messageAlerte(res) {
    return `Passage sous zéro ${GEL.quand(res.premier.heure, res.aujourdhui)}. `
      + `Minimum prévu : ${GEL.degres(res.min.temp)} ${GEL.quand(res.min.heure, res.aujourdhui)}. `
      + 'Pensez à rentrer les plantes !';
  },

  // Vérifie et notifie (une seule fois par épisode de gel). Utilisé par la page et en arrière-plan.
  async verifierEtNotifier(registration) {
    const cfg = await GEL.lireConfig();
    if (cfg.lat === null) return null;
    const data = await GEL.lirePrevisions(cfg.lat, cfg.lon);
    const res = GEL.analyser(data, cfg.seuil, cfg.heures);
    if (res.gel && registration && typeof Notification !== 'undefined'
        && Notification.permission === 'granted') {
      const cle = res.premier.heure.slice(0, 10);
      if (cfg.dernierAvis !== cle) {
        await registration.showNotification('🥶 Brrr ! Rentrez les plantes 🪴', {
          body: GEL.messageAlerte(res),
          icon: './icon-192.png',
          badge: './badge-96.png', // silhouette blanche : Android n'affiche que la forme dans la barre d'état
          tag: 'alerte-gel',
          renotify: true
        });
        cfg.dernierAvis = cle;
        await GEL.ecrireConfig(cfg);
      }
    }
    return { data, res, cfg };
  }
};
