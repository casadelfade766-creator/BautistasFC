// Especificación de casos de prueba para firestore.rules (Elecciones Bautistas FC)
// Referencia de cobertura para auditoría y verificación de las reglas de seguridad:
//
// 1. Lectura pública sin PII:
//    - get/list en /votos/{voteId} permitido para visitantes públicos y usuarios autenticados.
//    - get en /test/connection permitido; list/write denegados.
// 2. Creación de voto (/votos/{voteId}):
//    - Usuario autenticado con Google (email_verified == true) creando /votos/{uid} con campos válidos -> PERMITIDO.
//    - Usuario no autenticado o email_verified == false -> DENEGADO.
//    - Usuario intentando escribir en /votos/{otroUid} o con uid distinto -> DENEGADO.
//    - Candidato inválido, campos extra, apodo < 2 o > 28 chars, o updatedAt != request.time -> DENEGADO.
// 3. Actualización de voto (/votos/{voteId}):
//    - El mismo usuario cambiando candidato, modalidad (anónimo/apodo) y timestamps -> PERMITIDO.
//    - Otro usuario intentando modificar el voto ajeno o mutando uid -> DENEGADO.
// 4. Borrado (/votos/{voteId}):
//    - Cualquier delete -> DENEGADO.
// 5. Master Gate:
//    - Cualquier otra ruta (/admin/x, /users/x, etc.) -> DENEGADO.
export const FIRESTORE_RULES_TEST_CASES = [
  "allow_public_get_list_votos",
  "deny_unauthenticated_create_vote",
  "deny_create_other_uid_vote",
  "allow_verified_owner_create_valid_vote",
  "allow_verified_owner_update_vote",
  "deny_delete_vote",
  "deny_unmatched_collections"
];
