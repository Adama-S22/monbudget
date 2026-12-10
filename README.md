# MonBudget

Application personnelle de budget (installable sur iPhone), avec actus économiques et cours de l'or.

- Le budget est chiffré (AES-256) sur l'appareil avec le mot de passe de l'utilisateur. Il n'est **jamais** envoyé ni stocké dans ce dépôt.
- Ce dépôt ne contient que le code de l'application et des données **publiques** (`actus.json` : actus et cours de l'or, mis à jour deux fois par jour).
- L'application ne peut se connecter qu'à son propre site (politique de sécurité `connect-src 'self'`).
