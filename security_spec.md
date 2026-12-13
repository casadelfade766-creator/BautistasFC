# Security Spec — Elecciones Bautistas FC

## Roles y Acceso
- **Visitante público (sin sesión o con sesión)**: Puede leer resultados electorales de Presidencia (`/votos/{voteId}`) y Vicepresidencia (`/votos_vicepresidencia/{voteId}`) para ver ambos gráficos en directo y el registro de actividad (0 PII: solo se guarda `"Anónimo"` o un apodo público). Puede consultar `/test/connection` para verificar conectividad.
- **Votante autenticado con Google (`email_verified == true`)**: Puede crear y actualizar exclusivamente su propio documento en `/votos/{request.auth.uid}` (Presidencia) y, de forma totalmente independiente, en `/votos_vicepresidencia/{request.auth.uid}` (Vicepresidencia).

## Reglas e Invariantes
1. **Master Gate**: Denegación global por defecto (`match /{document=**} { allow read, write: if false; }`).
2. **Propiedad estricta (1 voto por cuenta y cargo)**: `voteId == request.auth.uid` y `incoming().uid == request.auth.uid` en ambas colecciones independientes.
3. **Integridad de esquema**:
   - `/votos/{voteId}`: `hasAll` y `hasOnly` con los 8 campos de Presidencia (`uid`, `candidateId`, `candidateName`, `voterName`, `isAnonymous`, `timeText`, `updatedMs`, `updatedAt`).
   - `/votos_vicepresidencia/{voteId}`: `hasAll` y `hasOnly` con los 9 campos de Vicepresidencia (`uid`, `cargo`, `candidateId`, `candidateName`, `voterName`, `isAnonymous`, `timeText`, `updatedMs`, `updatedAt`), con `cargo == 'vicepresidente'`.
4. **Validación de candidatura y privacidad**:
   - Presidencia: los 6 candidatos oficiales (`marmota`, `canelones`, `emperador`, `calvo`, `dorayaki`, `david`).
   - Vicepresidencia: únicamente los 3 candidatos oficiales (`david`, `marmota`, `dorayaki`).
   - Privacidad: si `isAnonymous == true`, `voterName == 'Anónimo'`; si `isAnonymous == false`, `voterName` entre 2 y 28 caracteres.
5. **Integridad temporal**: `updatedAt == request.time`.
6. **Sin borrados**: `allow delete: if false;` (los cambios de voto usan `update`).
7. **Ventanas horarias oficiales (Europe/Madrid)**:
   - Presidencia (`isVotingOpen()`): `request.time < timestamp.date(2026, 12, 11) + duration.time(21, 30, 0, 0)` (cierre 11/12/2026 a las 22:30:00 CET).
   - Vicepresidencia (`isViceVotingOpen()`): desde `timestamp.date(2026, 12, 12) + duration.time(8, 30, 0, 0)` hasta `timestamp.date(2026, 12, 12) + duration.time(20, 30, 0, 0)` (apertura sábado 12/12/2026 a las 09:30:00 CET y cierre a las 21:30:00 CET).
