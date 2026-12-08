# Diagnostic V5 : Declarative Web Push
Application statique indépendante des précédentes, aucun service worker installé, aucun serveur d'envoi public. Installer la PWA V5 sur iPhone (iOS 18.4+), choisir le mode déclaré et détecter les API. Refaire en mode normal puis Lockdown, sans exemption de site. Si window.pushManager manque, noter le résultat : aucun abonnement déclaratif ne peut être demandé par cette API.

Pour envoyer un vrai push : sur un PC avec Node.js et npm, copier le dossier sender, puis lancer dans celui-ci :
```sh
npm install
node sender.mjs init
node sender.mjs send
```
init génère une clé locale une seule fois et affiche uniquement la clé publique. Saisir celle-ci dans V5, toucher S'abonner, puis transférer le JSON privé sur le PC et le coller à la demande de send. Ne pas publier ce JSON, ni .vapid-local.json, ni le coller dans ChatGPT. L'émetteur ne cible que des endpoints HTTPS Apple et envoie un message visible avec TTL 120 s. Avant de valider l'envoi au PC, mettre la PWA en arrière-plan, la fermer ou verrouiller l'iPhone. Noter chaque résultat avec l'identifiant affiché. HTTP 2xx ne prouve pas l'affichage. Ne pas réutiliser les abonnements Ping-Out. Désabonner V5 à la fin.

Source : https://webkit.org/blog/16535/meet-declarative-web-push/
