# Collezioni da seguire

## Cosa vede l'utente
- Nuova pagina **Collezioni** (barra laterale e menu "More" su telefono) con tre tipi:
  - **Saghe**: le saghe TMDB (Il Signore degli Anelli, Harry Potter, Star Wars...).
  - **Persone**: registi, attori, autori (es. Nolan, Villeneuve).
  - **Universi curati**: raccolte fatte da noi dove TMDB non basta (es. Marvel Cinematic Universe, DC, Monsterverse), con film e serie in ordine.
- Pulsante **Segui** su: pagina della saga, pagina della persona, card nella pagina Collezioni, e nella pagina di un film ("Fa parte di: Saga X — Segui").
- Ogni collezione mostra le copertine in ordine di uscita, con barra di avanzamento "7 di 12 visti", cosa manca e cosa sta per uscire.
- In **Home** una fila "Le tue collezioni" con avanzamento e prossimo titolo da vedere.
- **Notifiche** quando esce o viene annunciato un nuovo titolo di una collezione seguita.
- Sul profilo, le collezioni seguite visibili secondo la visibilità già scelta dall'utente.

## Ordine di lavoro
1. Tabella delle collezioni seguite e degli universi curati.
2. Pagina saga (`/collection/$id`) e pulsante Segui su pagina persona.
3. Pagina Collezioni con ricerca saghe/persone e universi in evidenza.
4. Fila in Home e avanzamento.
5. Notifiche nuove uscite (controllo al caricamento delle notifiche, senza job periodici).

## Dettagli tecnici
- Tabella `collection_follows(user_id, kind 'tmdb_collection'|'person'|'curated', ref_id, created_at)`, unica per (user, kind, ref); lettura via `can_view_profile`, scrittura solo proprietario. GRANT + RLS.
- Tabelle `curated_collections(slug, name, cover)` e `curated_collection_items(collection_id, media_type, tmdb_id, position)`; sola lettura per utenti autenticati, scrittura admin via `has_role`. Seed iniziale MCU/DC/Monsterverse.
- Server functions in `src/lib/collections.functions.ts`: dettagli saga da TMDB `/collection/{id}`, filmografia persona da `/person/{id}/combined_credits` (per registi filtrata a job=Director), avanzamento calcolato dalla libreria watched.
- Notifiche: confronto titoli della collezione con le date già viste, salvando l'ultimo controllo su `collection_follows.last_checked_at`.
