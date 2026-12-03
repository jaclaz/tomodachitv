# Voto 0, amici rapidi e "Consiglia" con chat

## 1. Voto 0

- Il voto onigiri passa da 0.5–5.0 a 0–5.0: nuovo pulsante "0" (onigiri vuoto) a sinistra della fila, anche da tastiera (freccia sinistra/Home arriva a 0).
- "0" è un voto reale, distinto da "nessun voto" (che si rimuove col tasto di cancellazione esistente).
- 0 non conta come "mi piace" in raccomandazioni/trend (soglie ≥ 3.5 invariate).

## 2. Quick link agli amici (pagina Tomodachi)

- Sotto la barra di ricerca, fila orizzontale di avatar (max 8) degli amici con cui interagisci di più; tocco → profilo.
- Frequenza = consigli scambiati e messaggi in chat (ultimi 30 giorni, peso maggiore) + persone che segui con attività recente. Senza dati: amici seguiti più recenti.

## 3. "Consiglia" stile Spotify

- Tasto "Consiglia" nella pagina di film e serie → finestra con ricerca amici (persone che segui o che ti seguono), selezione multipla, e gruppi salvati ("Crea gruppo" con nome e membri) riutilizzabili. Messaggio opzionale.
- Il tasto usa l'icona per inviare invece che avere il testo, perché ci sono già troppi tasti
- Invio crea una conversazione legata al titolo con quelle persone (se esiste già lo stesso gruppo per lo stesso titolo, si riusa).
- Ogni destinatario riceve una notifica "X ti ha consigliato Y" (nuovo interruttore "Consigli" nelle preferenze notifiche).
- Pagina Tomodachi: nuova sezione "Consigli" sopra il feed, con poster, chi l'ha mandato, anteprima ultimo messaggio e badge non letti; tocco → chat.
- Chat: messaggi in tempo reale. Visibile anche dentro la pagina del film/serie, ma solo ai partecipanti della conversazione.

## Dettagli tecnici

- Migration: vincolo `user_ratings.rating` → `rating >= 0`; aggiornare la validazione server del voto e `rating-input.tsx` (STEPS con 0).
- Nuove tabelle (GRANT + RLS, `(select auth.uid())`, indici):
  - `friend_groups` (owner_id, name) + `friend_group_members` (group_id, user_id): solo il proprietario legge/scrive.
  - `recommendation_threads` (created_by, media_type, tmdb_id, title, poster_path, created_at, last_message_at)
  - `recommendation_participants` (thread_id, user_id, last_read_at): lettura tramite funzione SECURITY DEFINER `user_thread_ids()` per evitare ricorsione.
  - `recommendation_messages` (thread_id, sender_id, body, created_at): leggi/scrivi solo se partecipante; sender = te.
- Server functions: `sendRecommendation` (crea/riusa thread, inserisce partecipanti, primo messaggio, notifiche con dedupe), `listThreads`, `getThreadForTitle`, `postMessage`, `markRead`, `getFrequentFriends`.
- Destinatari validati lato server (solo utenti con relazione di follow).
- Realtime per i messaggi seguendo la skill cloud-realtime (doorbell trigger).
- `notification_preferences.recommendations boolean default true`.
- Test: helper di punteggio "amici frequenti" e regola del voto 0–5 a passi di 0.5.