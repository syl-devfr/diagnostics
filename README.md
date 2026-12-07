# Diagnostics web

Site statique sans dépendance ni collecte de rapports. Activer GitHub Pages depuis main, dossier / (root).

## iOS Lockdown
Ouvrir ios-lockdown/ en HTTPS, choisir le mode déclaré et lancer les tests. Copier le rapport. Refaire après fermeture complète pour vérifier les marqueurs. Tester aussi via Ajout à l’écran d’accueil. Après un premier chargement et activation du service worker, couper Wi-Fi et données mobiles, recharger et relancer. WebAuthn et caméra sont facultatifs. Une assertion reçue n’est pas une preuve de signature vérifiée. Supprimer la passkey de test manuellement. Aucun test ne manipule les clés réelles de Ping-Out. Un timeout est indéterminé.

Contexte : syl-devfr/Ping-Out-syl#9.
