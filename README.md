# Chacun sa part

Application web pour faire les comptes entre amis (« Qui doit quoi ? ») et organiser qui apporte quoi (« Qui amène quoi ? »).

- Chaque événement se partage par un lien (SMS, WhatsApp…), sans compte à créer.
- Les données sont stockées dans Firebase (Firestore + authentification anonyme et lien par e-mail).
- La configuration Firebase se trouve dans `config.js`.
- Les règles de sécurité à coller dans Firebase sont dans `firestore.rules`.

Hébergement : GitHub Pages (Settings → Pages → branche `main`, dossier `/`).
